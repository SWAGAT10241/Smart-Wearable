const assert = require("node:assert/strict");
const { describe, it } = require("node:test");
const {
  encodeAsciiBytes,
  parseAuthorizationChallenge,
  serializeAuthorizationReceipt,
} = require("../src/lib/ble/authorization");

const deviceId = "b3fdc7e3-995b-4f32-9d37-c8aaf9bb9f2a";
const challengeId = "6e8f6f5d-747a-4a01-8c5e-2be9b8a3d5ae";
const nonce = "A".repeat(43);
const receipt = {
  receiptVersion: 1,
  scope: "TELEMETRY",
  deviceId,
  userId: "507f1f77bcf86cd799439011",
  challengeId,
  nonce,
  issuedAtUnixMs: 1791440400000,
  leaseSeconds: 900,
  signature: "B".repeat(86),
};

describe("BLE telemetry authorization", () => {
  it("parses and normalizes a telemetry challenge", () => {
    const challenge = parseAuthorizationChallenge(
      JSON.stringify({
        deviceId: deviceId.toUpperCase(),
        challengeId,
        nonce,
      }),
    );

    assert.equal(challenge.deviceId, deviceId.toUpperCase());
  });

  it("rejects malformed challenges and invalid receipts", () => {
    assert.throws(() => parseAuthorizationChallenge("{"));
    assert.throws(() =>
      serializeAuthorizationReceipt({ ...receipt, leaseSeconds: 0 }),
    );
  });

  it("encodes the signed receipt as one ASCII BLE payload", () => {
    const serialized = serializeAuthorizationReceipt(receipt);
    const bytes = encodeAsciiBytes(serialized);

    assert.equal(bytes.length, serialized.length);
    assert.deepEqual(bytes, Array.from(serialized, (char) => char.charCodeAt(0)));
  });
});
