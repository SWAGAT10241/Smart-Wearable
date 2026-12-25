const {
  setupTwoFactor,
  enableTwoFactor,
  disableTwoFactor,
} = require("../services/twoFactorService");
const { generateTotpCode } = require("../utils/totp");

function createFakeUserModel(user) {
  return {
    findById: jest.fn(() => ({
      select: jest.fn(async () => user),
    })),
  };
}

describe("twoFactorService", () => {
  test("runs setup -> reject invalid code -> enable -> disable lifecycle", async () => {
    const user = {
      email: "operator@trailguard.test",
      twoFactorEnabled: false,
      twoFactorSecret: null,
      twoFactorPendingSecret: null,
      save: jest.fn(async () => {}),
    };
    const UserModel = createFakeUserModel(user);

    const setup = await setupTwoFactor("u1", { UserModel });
    expect(setup.secret).toBeTruthy();
    expect(setup.otpauthUri).toContain("otpauth://totp/TrailGuard:");
    expect(user.twoFactorEnabled).toBe(false);
    expect(user.twoFactorPendingSecret).toBe(setup.secret);

    const nowMs = 1700000000000;
    await expect(
      enableTwoFactor("u1", "000000", { UserModel, timestampMs: nowMs }),
    ).rejects.toMatchObject({ statusCode: 400, code: "INVALID_TOTP_CODE" });

    const validCode = generateTotpCode(setup.secret, { timestampMs: nowMs });
    const enabled = await enableTwoFactor("u1", validCode, {
      UserModel,
      timestampMs: nowMs,
    });
    expect(enabled).toEqual({ twoFactorEnabled: true });
    expect(user.twoFactorEnabled).toBe(true);
    expect(user.twoFactorSecret).toBe(setup.secret);
    expect(user.twoFactorPendingSecret).toBeNull();

    const disableCode = generateTotpCode(setup.secret, { timestampMs: nowMs });
    const disabled = await disableTwoFactor("u1", disableCode, {
      UserModel,
      timestampMs: nowMs,
    });
    expect(disabled).toEqual({ twoFactorEnabled: false });
    expect(user.twoFactorEnabled).toBe(false);
    expect(user.twoFactorSecret).toBeNull();
  });
});
