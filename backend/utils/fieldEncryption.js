const crypto = require("crypto");

const ENVELOPE_PREFIX = "enc:v1:";
const KEYRING_ENVELOPE_PREFIX = "enc:v2:";
const ALGORITHM = "aes-256-gcm";
const IV_BYTES = 12;
const KEY_BYTES = 32;
const KEY_ID_REGEX = /^[a-zA-Z0-9_-]{1,32}$/;

/**
 * Normalizes a caller-supplied secret into a 32-byte Buffer suitable for AES-256-GCM.
 * Accepts a 32-byte Buffer, 64-char hex string, or arbitrary passphrase (SHA-256 derived).
 */
function normalizeKey(rawKey) {
  if (Buffer.isBuffer(rawKey)) {
    if (rawKey.length !== KEY_BYTES) {
      throw new Error(`Field encryption key Buffer must be exactly ${KEY_BYTES} bytes`);
    }
    return rawKey;
  }
  if (typeof rawKey !== "string" || !rawKey.trim()) {
    throw new Error("Field encryption key is required");
  }
  const trimmed = rawKey.trim();
  if (/^[0-9a-fA-F]{64}$/.test(trimmed)) {
    return Buffer.from(trimmed, "hex");
  }
  return crypto.createHash("sha256").update(trimmed, "utf8").digest();
}

function isKeyring(keyOrRing) {
  return (
    Boolean(keyOrRing) &&
    typeof keyOrRing === "object" &&
    !Buffer.isBuffer(keyOrRing) &&
    Boolean(keyOrRing.keys && typeof keyOrRing.keys === "object")
  );
}

function resolveEncryptKey(keyOrRing, explicitKeyId) {
  if (!isKeyring(keyOrRing)) {
    const keyId = explicitKeyId ? String(explicitKeyId).trim() : null;
    if (keyId && !KEY_ID_REGEX.test(keyId)) {
      throw new Error("Invalid encryption keyId format");
    }
    return { keyId, key: normalizeKey(keyOrRing) };
  }

  const keyId = String(explicitKeyId || keyOrRing.activeKeyId || "").trim();
  if (!KEY_ID_REGEX.test(keyId)) {
    throw new Error("Active keyring keyId is required and must be alphanumeric/hyphen/underscore");
  }
  const raw = keyOrRing.keys[keyId];
  if (!raw) {
    throw new Error(`Encryption keyId '${keyId}' not found in keyring`);
  }
  return { keyId, key: normalizeKey(raw) };
}

function resolveDecryptKey(keyOrRing, envelopeKeyId) {
  if (!isKeyring(keyOrRing)) {
    return normalizeKey(keyOrRing);
  }
  if (envelopeKeyId) {
    const raw = keyOrRing.keys[envelopeKeyId];
    if (!raw) {
      throw new Error(`Decryption keyId '${envelopeKeyId}' not found in keyring`);
    }
    return normalizeKey(raw);
  }
  const legacyRaw =
    keyOrRing.legacyKey ||
    keyOrRing.keys.v1 ||
    keyOrRing.keys[keyOrRing.activeKeyId];
  if (!legacyRaw) {
    throw new Error("No fallback key available in keyring for legacy enc:v1 envelope");
  }
  return normalizeKey(legacyRaw);
}

function isEncryptedField(value) {
  return (
    typeof value === "string" &&
    (value.startsWith(ENVELOPE_PREFIX) || value.startsWith(KEYRING_ENVELOPE_PREFIX))
  );
}

/**
 * Encrypts a single sensitive field value with AES-256-GCM and a fresh random 12-byte IV.
 * Supports single-key (`enc:v1:...`) and keyring rotation (`enc:v2:<keyId>:...`) envelopes.
 */
function encryptField(plaintext, keyOrRing, { keyId: explicitKeyId } = {}) {
  if (plaintext === null || plaintext === undefined || plaintext === "") {
    return plaintext;
  }
  if (isEncryptedField(plaintext)) {
    return plaintext;
  }

  const { keyId, key } = resolveEncryptKey(keyOrRing, explicitKeyId);
  const iv = crypto.randomBytes(IV_BYTES);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  const ciphertext = Buffer.concat([
    cipher.update(String(plaintext), "utf8"),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();

  if (keyId) {
    return [
      "enc",
      "v2",
      keyId,
      iv.toString("base64"),
      authTag.toString("base64"),
      ciphertext.toString("base64"),
    ].join(":");
  }

  return [
    "enc",
    "v1",
    iv.toString("base64"),
    authTag.toString("base64"),
    ciphertext.toString("base64"),
  ].join(":");
}

/**
 * Decrypts an `enc:v1:` or `enc:v2:<keyId>:` AES-256-GCM field envelope.
 * Rejects tampered/corrupted envelopes or wrong keys via GCM auth-tag verification.
 */
function decryptField(value, keyOrRing, { passthroughLegacy = true } = {}) {
  if (value === null || value === undefined || value === "") {
    return value;
  }
  if (!isEncryptedField(value)) {
    if (passthroughLegacy) return value;
    throw new Error("Value is not a valid encrypted field envelope");
  }

  const parts = value.split(":");
  let envelopeKeyId = null;
  let ivB64;
  let tagB64;
  let cipherB64;

  if (value.startsWith(ENVELOPE_PREFIX)) {
    if (parts.length !== 5) {
      throw new Error("Malformed enc:v1 field envelope");
    }
    [, , ivB64, tagB64, cipherB64] = parts;
  } else {
    if (parts.length !== 6 || !KEY_ID_REGEX.test(parts[2])) {
      throw new Error("Malformed enc:v2 field envelope");
    }
    [, , envelopeKeyId, ivB64, tagB64, cipherB64] = parts;
  }

  const key = resolveDecryptKey(keyOrRing, envelopeKeyId);
  const iv = Buffer.from(ivB64, "base64");
  const authTag = Buffer.from(tagB64, "base64");
  const ciphertext = Buffer.from(cipherB64, "base64");

  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);

  return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString("utf8");
}

function needsReencryption(value, keyring) {
  if (value === null || value === undefined || value === "") {
    return false;
  }
  if (!isKeyring(keyring)) {
    throw new Error("Keyring object is required to check rotation state");
  }
  const targetPrefix = `${KEYRING_ENVELOPE_PREFIX}${keyring.activeKeyId}:`;
  return typeof value !== "string" || !value.startsWith(targetPrefix);
}

/**
 * Re-encrypts an existing value (plaintext, `enc:v1`, or retired `enc:v2`)
 * under `keyring.activeKeyId`. Returns unchanged if already encrypted with the active key.
 */
function reencryptField(value, keyring, options) {
  if (!needsReencryption(value, keyring)) {
    return value;
  }
  const plaintext = decryptField(value, keyring, options);
  return encryptField(plaintext, keyring);
}

function transformFields(record, fieldNames = [], transformer) {
  if (!record || typeof record !== "object") return record;
  const copy = { ...record };
  for (const name of fieldNames) {
    if (Object.prototype.hasOwnProperty.call(copy, name)) {
      copy[name] = transformer(copy[name]);
    }
  }
  return copy;
}

function encryptFields(record, fieldNames = [], keyOrRing, options) {
  return transformFields(record, fieldNames, (val) => encryptField(val, keyOrRing, options));
}

function decryptFields(record, fieldNames = [], keyOrRing, options) {
  return transformFields(record, fieldNames, (val) => decryptField(val, keyOrRing, options));
}

function reencryptFields(record, fieldNames = [], keyring, options) {
  return transformFields(record, fieldNames, (val) => reencryptField(val, keyring, options));
}

module.exports = {
  ENVELOPE_PREFIX,
  KEYRING_ENVELOPE_PREFIX,
  normalizeKey,
  isEncryptedField,
  needsReencryption,
  encryptField,
  decryptField,
  reencryptField,
  encryptFields,
  decryptFields,
  reencryptFields,
};
