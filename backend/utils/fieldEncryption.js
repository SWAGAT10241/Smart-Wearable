const crypto = require("crypto");

const ENVELOPE_PREFIX = "enc:v1:";
const ALGORITHM = "aes-256-gcm";
const IV_BYTES = 12;
const KEY_BYTES = 32;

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

function isEncryptedField(value) {
  return typeof value === "string" && value.startsWith(ENVELOPE_PREFIX);
}

/**
 * Encrypts a single sensitive field value with AES-256-GCM and a fresh random 12-byte IV.
 * Output format: `enc:v1:<iv_base64>:<tag_base64>:<ciphertext_base64>`.
 */
function encryptField(plaintext, rawKey) {
  if (plaintext === null || plaintext === undefined || plaintext === "") {
    return plaintext;
  }
  if (isEncryptedField(plaintext)) {
    return plaintext;
  }

  const key = normalizeKey(rawKey);
  const iv = crypto.randomBytes(IV_BYTES);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  const ciphertext = Buffer.concat([
    cipher.update(String(plaintext), "utf8"),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();

  return [
    "enc",
    "v1",
    iv.toString("base64"),
    authTag.toString("base64"),
    ciphertext.toString("base64"),
  ].join(":");
}

/**
 * Decrypts an `enc:v1:` AES-256-GCM field envelope.
 * Rejects tampered/corrupted envelopes or wrong keys via GCM auth-tag verification.
 */
function decryptField(value, rawKey, { passthroughLegacy = true } = {}) {
  if (value === null || value === undefined || value === "") {
    return value;
  }
  if (!isEncryptedField(value)) {
    if (passthroughLegacy) return value;
    throw new Error("Value is not a valid enc:v1 field envelope");
  }

  const parts = value.split(":");
  if (parts.length !== 5) {
    throw new Error("Malformed enc:v1 field envelope");
  }

  const [, , ivB64, tagB64, cipherB64] = parts;
  const key = normalizeKey(rawKey);
  const iv = Buffer.from(ivB64, "base64");
  const authTag = Buffer.from(tagB64, "base64");
  const ciphertext = Buffer.from(cipherB64, "base64");

  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);

  return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString("utf8");
}

function encryptFields(record, fieldNames = [], rawKey) {
  if (!record || typeof record !== "object") return record;
  const copy = { ...record };
  for (const name of fieldNames) {
    if (Object.prototype.hasOwnProperty.call(copy, name)) {
      copy[name] = encryptField(copy[name], rawKey);
    }
  }
  return copy;
}

function decryptFields(record, fieldNames = [], rawKey, options) {
  if (!record || typeof record !== "object") return record;
  const copy = { ...record };
  for (const name of fieldNames) {
    if (Object.prototype.hasOwnProperty.call(copy, name)) {
      copy[name] = decryptField(copy[name], rawKey, options);
    }
  }
  return copy;
}

module.exports = {
  ENVELOPE_PREFIX,
  normalizeKey,
  isEncryptedField,
  encryptField,
  decryptField,
  encryptFields,
  decryptFields,
};
