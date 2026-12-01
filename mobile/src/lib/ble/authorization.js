const UUID_V4_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const BASE64URL_32_BYTE_PATTERN = /^[A-Za-z0-9_-]{43}$/;
const BASE64URL_SIGNATURE_PATTERN = /^[A-Za-z0-9_-]{86}$/;
const RECEIPT_KEYS = [
  "receiptVersion",
  "scope",
  "deviceId",
  "userId",
  "challengeId",
  "nonce",
  "issuedAtUnixMs",
  "leaseSeconds",
  "signature",
];

function parseAuthorizationChallenge(text) {
  let challenge;
  try {
    challenge = JSON.parse(text);
  } catch {
    throw new Error("The wearable returned an invalid authorization challenge.");
  }

  if (
    typeof challenge?.deviceId !== "string" ||
    !UUID_V4_PATTERN.test(challenge.deviceId) ||
    typeof challenge.challengeId !== "string" ||
    !UUID_V4_PATTERN.test(challenge.challengeId) ||
    typeof challenge.nonce !== "string" ||
    !BASE64URL_32_BYTE_PATTERN.test(challenge.nonce)
  ) {
    throw new Error("The wearable returned an incomplete authorization challenge.");
  }

  return { ...challenge, deviceId: challenge.deviceId.toUpperCase() };
}

function serializeAuthorizationReceipt(receipt) {
  if (
    receipt === null ||
    typeof receipt !== "object" ||
    Array.isArray(receipt) ||
    Object.keys(receipt).length !== RECEIPT_KEYS.length ||
    !RECEIPT_KEYS.every((key) => Object.hasOwn(receipt, key)) ||
    receipt?.receiptVersion !== 1 ||
    receipt.scope !== "TELEMETRY" ||
    typeof receipt.deviceId !== "string" ||
    !UUID_V4_PATTERN.test(receipt.deviceId) ||
    typeof receipt.userId !== "string" ||
    !/^[a-f0-9]{24}$/i.test(receipt.userId) ||
    typeof receipt.challengeId !== "string" ||
    !UUID_V4_PATTERN.test(receipt.challengeId) ||
    typeof receipt.nonce !== "string" ||
    !BASE64URL_32_BYTE_PATTERN.test(receipt.nonce) ||
    !Number.isSafeInteger(receipt.issuedAtUnixMs) ||
    receipt.issuedAtUnixMs <= 0 ||
    !Number.isInteger(receipt.leaseSeconds) ||
    receipt.leaseSeconds < 1 ||
    receipt.leaseSeconds > 900 ||
    typeof receipt.signature !== "string" ||
    !BASE64URL_SIGNATURE_PATTERN.test(receipt.signature)
  ) {
    throw new Error("The backend returned an invalid telemetry authorization receipt.");
  }

  const serialized = JSON.stringify(receipt);
  if (serialized.length > 512 || !/^[\x00-\x7f]*$/.test(serialized)) {
    throw new Error("The telemetry authorization receipt exceeds the BLE limit.");
  }
  return serialized;
}

function encodeAsciiBytes(value) {
  if (typeof value !== "string" || !/^[\x00-\x7f]*$/.test(value)) {
    throw new TypeError("BLE authorization data must contain ASCII characters.");
  }
  return Array.from(value, (character) => character.charCodeAt(0));
}

module.exports = {
  encodeAsciiBytes,
  parseAuthorizationChallenge,
  serializeAuthorizationReceipt,
};
