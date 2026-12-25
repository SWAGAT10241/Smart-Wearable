const {
  base32Encode,
  base32Decode,
  generateTotpSecret,
  generateTotpCode,
  verifyTotpCode,
  buildOtpAuthUri,
} = require("../utils/totp");

describe("RFC 6238 TOTP utility", () => {
  test("base32 encode/decode round-trips cleanly", () => {
    const raw = Buffer.from("TrailGuard-2FA-Test");
    const encoded = base32Encode(raw);
    expect(base32Decode(encoded)).toEqual(raw);
  });

  test("generates and verifies 6-digit TOTP codes within +/-1 time step window", () => {
    const secret = generateTotpSecret();
    const baseMs = 1700000000000;
    const code = generateTotpCode(secret, { timestampMs: baseMs });

    expect(code).toMatch(/^\d{6}$/);
    expect(verifyTotpCode(secret, code, { timestampMs: baseMs })).toBe(true);
    expect(verifyTotpCode(secret, code, { timestampMs: baseMs + 30000 })).toBe(true);
    expect(verifyTotpCode(secret, code, { timestampMs: baseMs - 30000 })).toBe(true);
    expect(verifyTotpCode(secret, code, { timestampMs: baseMs + 120000 })).toBe(false);
    expect(verifyTotpCode(secret, "abc123", { timestampMs: baseMs })).toBe(false);
    expect(verifyTotpCode(secret, "12345", { timestampMs: baseMs })).toBe(false);
  });

  test("builds standard otpauth:// provisioning URI", () => {
    const uri = buildOtpAuthUri({
      secret: "JBSWY3DPEHPK3PXP",
      accountName: "rescuer@trailguard.test",
      issuer: "TrailGuard",
    });

    expect(uri).toContain("otpauth://totp/TrailGuard:rescuer%40trailguard.test?");
    expect(uri).toContain("secret=JBSWY3DPEHPK3PXP");
    expect(uri).toContain("digits=6");
    expect(uri).toContain("period=30");
  });
});
