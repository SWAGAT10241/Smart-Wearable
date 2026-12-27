const {
  ENVELOPE_PREFIX,
  isEncryptedField,
  encryptField,
  decryptField,
  encryptFields,
  decryptFields,
} = require("../utils/fieldEncryption");

const TEST_KEY = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";
const WRONG_KEY = "fedcba9876543210fedcba9876543210fedcba9876543210fedcba9876543210";

describe("fieldEncryption (AES-256-GCM)", () => {
  test("round-trips sensitive strings with unique random IVs per encryption", () => {
    const first = encryptField("+91-9876543210", TEST_KEY);
    const second = encryptField("+91-9876543210", TEST_KEY);

    expect(isEncryptedField(first)).toBe(true);
    expect(first.startsWith(ENVELOPE_PREFIX)).toBe(true);
    expect(first).not.toBe(second);
    expect(decryptField(first, TEST_KEY)).toBe("+91-9876543210");
    expect(decryptField(second, TEST_KEY)).toBe("+91-9876543210");
  });

  test("rejects wrong keys and tampered envelopes", () => {
    const encrypted = encryptField("Emergency Contact", TEST_KEY);
    expect(() => decryptField(encrypted, WRONG_KEY)).toThrow();

    const parts = encrypted.split(":");
    parts[4] = Buffer.from("tampered").toString("base64");
    expect(() => decryptField(parts.join(":"), TEST_KEY)).toThrow();
  });

  test("passes through empty values and legacy plaintext when configured", () => {
    expect(encryptField("", TEST_KEY)).toBe("");
    expect(encryptField(null, TEST_KEY)).toBeNull();
    expect(decryptField("legacy-phone", TEST_KEY)).toBe("legacy-phone");
    expect(() =>
      decryptField("legacy-phone", TEST_KEY, { passthroughLegacy: false }),
    ).toThrow();
  });

  test("encryptFields and decryptFields transform only selected keys", () => {
    const input = {
      name: "Swagat",
      phoneNumber: "+91-1111111111",
      emergencyContactPhone: "+91-2222222222",
    };

    const encrypted = encryptFields(
      input,
      ["phoneNumber", "emergencyContactPhone"],
      TEST_KEY,
    );
    expect(encrypted.name).toBe("Swagat");
    expect(isEncryptedField(encrypted.phoneNumber)).toBe(true);
    expect(isEncryptedField(encrypted.emergencyContactPhone)).toBe(true);

    const decrypted = decryptFields(
      encrypted,
      ["phoneNumber", "emergencyContactPhone"],
      TEST_KEY,
    );
    expect(decrypted).toEqual(input);
  });
});
