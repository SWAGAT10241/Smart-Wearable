const jwt = require("jsonwebtoken");
const {
  issueStepUpToken,
  verifyStepUpToken,
  changePassword,
} = require("../services/stepUpAuthService");
const { generateTotpSecret, generateTotpCode } = require("../utils/totp");

function createFakeUserModel(user) {
  return {
    findById: jest.fn(() => ({
      select: jest.fn(async () => user),
    })),
  };
}

describe("stepUpAuthService", () => {
  const secret = "test-step-up-signing-secret";

  test("issues short-lived step-up token with valid password and verifies owner", async () => {
    const user = {
      _id: "user-123",
      password: "hashed-password",
      twoFactorEnabled: false,
      comparePassword: jest.fn(async (pw) => pw === "correct-horse"),
    };
    const UserModel = createFakeUserModel(user);

    await expect(
      issueStepUpToken("user-123", { currentPassword: "wrong" }, { UserModel, secret }),
    ).rejects.toMatchObject({ statusCode: 401, code: "STEP_UP_INVALID_PASSWORD" });

    const { stepUpToken, expiresInSeconds } = await issueStepUpToken(
      "user-123",
      { currentPassword: "correct-horse" },
      { UserModel, secret },
    );

    expect(expiresInSeconds).toBe(300);
    const decoded = verifyStepUpToken(stepUpToken, "user-123", { secret });
    expect(decoded.type).toBe("step_up");

    expect(() =>
      verifyStepUpToken(stepUpToken, "user-999", { secret }),
    ).toThrow(/does not match operator/i);
  });

  test("requires valid TOTP code when 2FA is enabled and rejects forged non-step-up tokens", async () => {
    const totpSecret = generateTotpSecret();
    const nowMs = 1700000000000;
    const validTotp = generateTotpCode(totpSecret, { timestampMs: nowMs });
    const user = {
      _id: "user-2fa",
      password: "hashed-password",
      twoFactorEnabled: true,
      twoFactorSecret: totpSecret,
      comparePassword: jest.fn(async () => true),
    };
    const UserModel = createFakeUserModel(user);

    await expect(
      issueStepUpToken(
        "user-2fa",
        { currentPassword: "ignored-without-totp" },
        { UserModel, secret, timestampMs: nowMs },
      ),
    ).rejects.toMatchObject({ statusCode: 401, code: "STEP_UP_INVALID_CODE" });

    const { stepUpToken } = await issueStepUpToken(
      "user-2fa",
      { totpCode: validTotp },
      { UserModel, secret, timestampMs: nowMs },
    );
    expect(verifyStepUpToken(stepUpToken, "user-2fa", { secret }).sub).toBe("user-2fa");

    const normalSessionJwt = jwt.sign({ id: "user-2fa" }, secret, { expiresIn: "1h" });
    expect(() =>
      verifyStepUpToken(normalSessionJwt, "user-2fa", { secret }),
    ).toThrow(/does not match operator/i);
  });

  test("validates password length and saves updated password", async () => {
    const user = {
      _id: "user-pw",
      password: "old-hashed-password",
      save: jest.fn(async () => {}),
    };
    const UserModel = createFakeUserModel(user);

    await expect(
      changePassword("user-pw", { newPassword: "short" }, { UserModel }),
    ).rejects.toMatchObject({ statusCode: 400, code: "WEAK_PASSWORD" });

    const res = await changePassword(
      "user-pw",
      { newPassword: "trailguard-new-password-2027" },
      { UserModel },
    );
    expect(res).toEqual({ updated: true });
    expect(user.password).toBe("trailguard-new-password-2027");
    expect(user.save).toHaveBeenCalledTimes(1);
  });
});
