const crypto = require("crypto");

const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const DEFAULT_STEP_SECONDS = 30;
const DEFAULT_DIGITS = 6;
const DEFAULT_WINDOW = 1;

function base32Encode(buffer) {
  let bits = 0;
  let value = 0;
  let output = "";

  for (let i = 0; i < buffer.length; i += 1) {
    value = (value << 8) | buffer[i];
    bits += 8;

    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }

  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }

  return output;
}

function base32Decode(encoded) {
  const cleaned = String(encoded || "")
    .toUpperCase()
    .replace(/[\s=-]+/g, "");

  let bits = 0;
  let value = 0;
  const bytes = [];

  for (let i = 0; i < cleaned.length; i += 1) {
    const idx = BASE32_ALPHABET.indexOf(cleaned[i]);
    if (idx === -1) {
      throw new Error("Invalid Base32 character in TOTP secret");
    }

    value = (value << 5) | idx;
    bits += 5;

    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }

  return Buffer.from(bytes);
}

function generateTotpSecret(byteLength = 20) {
  return base32Encode(crypto.randomBytes(byteLength));
}

function generateTotpCode(
  secret,
  {
    timestampMs = Date.now(),
    stepSeconds = DEFAULT_STEP_SECONDS,
    digits = DEFAULT_DIGITS,
  } = {},
) {
  const key = base32Decode(secret);
  const counter = Math.floor(timestampMs / 1000 / stepSeconds);
  const counterBuffer = Buffer.alloc(8);
  counterBuffer.writeBigUInt64BE(BigInt(counter), 0);

  const digest = crypto
    .createHmac("sha1", key)
    .update(counterBuffer)
    .digest();

  const offset = digest[digest.length - 1] & 0x0f;
  const binary =
    ((digest[offset] & 0x7f) << 24) |
    ((digest[offset + 1] & 0xff) << 16) |
    ((digest[offset + 2] & 0xff) << 8) |
    (digest[offset + 3] & 0xff);

  const code = binary % Math.pow(10, digits);
  return String(code).padStart(digits, "0");
}

function verifyTotpCode(
  secret,
  token,
  {
    timestampMs = Date.now(),
    window = DEFAULT_WINDOW,
    stepSeconds = DEFAULT_STEP_SECONDS,
    digits = DEFAULT_DIGITS,
  } = {},
) {
  const normalized = String(token || "").trim();
  if (!/^\d+$/.test(normalized) || normalized.length !== digits) {
    return false;
  }

  const tokenBuffer = Buffer.from(normalized, "utf8");
  for (let delta = -window; delta <= window; delta += 1) {
    const candidate = generateTotpCode(secret, {
      timestampMs: timestampMs + delta * stepSeconds * 1000,
      stepSeconds,
      digits,
    });
    const candidateBuffer = Buffer.from(candidate, "utf8");
    if (
      candidateBuffer.length === tokenBuffer.length &&
      crypto.timingSafeEqual(candidateBuffer, tokenBuffer)
    ) {
      return true;
    }
  }

  return false;
}

function buildOtpAuthUri({
  secret,
  accountName,
  issuer = "TrailGuard",
  digits = DEFAULT_DIGITS,
  period = DEFAULT_STEP_SECONDS,
} = {}) {
  const safeIssuer = encodeURIComponent(issuer);
  const safeAccount = encodeURIComponent(accountName || "operator");
  const params = new URLSearchParams({
    secret,
    issuer,
    algorithm: "SHA1",
    digits: String(digits),
    period: String(period),
  });
  return `otpauth://totp/${safeIssuer}:${safeAccount}?${params.toString()}`;
}

module.exports = {
  base32Encode,
  base32Decode,
  generateTotpSecret,
  generateTotpCode,
  verifyTotpCode,
  buildOtpAuthUri,
};
