const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const config = require("../config/env");
const AppError = require("../utils/appError");
const { verifyTotpCode } = require("../utils/totp");

const STEP_UP_TTL_SECONDS = 300; // 5 minutes
const MIN_PASSWORD_LENGTH = 8;

/**
 * Issues a short-lived single-purpose step-up verification token after
 * re-verifying the operator's active second factor (if 2FA is enabled) or password.
 */
async function issueStepUpToken(
  userId,
  { currentPassword, totpCode } = {},
  { UserModel = User, jwtLib = jwt, secret = config.jwtSecret, timestampMs } = {},
) {
  const user = await UserModel.findById(userId).select(
    "+password +twoFactorSecret twoFactorEnabled authProvider",
  );
  if (!user) {
    throw new AppError("User not found", 404, "USER_NOT_FOUND");
  }

  if (user.twoFactorEnabled && user.twoFactorSecret) {
    if (!totpCode || !verifyTotpCode(user.twoFactorSecret, totpCode, { timestampMs })) {
      throw new AppError(
        "Valid 6-digit authenticator code required for step-up verification",
        401,
        "STEP_UP_INVALID_CODE",
      );
    }
  } else if (user.password) {
    if (!currentPassword || typeof currentPassword !== "string") {
      throw new AppError(
        "Current password required for step-up verification",
        401,
        "STEP_UP_REQUIRED",
      );
    }
    const matches = await user.comparePassword(currentPassword);
    if (!matches) {
      throw new AppError("Current password is incorrect", 401, "STEP_UP_INVALID_PASSWORD");
    }
  } else {
    throw new AppError(
      "Enable 2FA or set a local password to perform step-up re-authentication",
      403,
      "STEP_UP_UNAVAILABLE",
    );
  }

  const token = jwtLib.sign(
    {
      sub: String(user._id),
      type: "step_up",
      jti: crypto.randomUUID(),
    },
    secret,
    { expiresIn: STEP_UP_TTL_SECONDS },
  );

  return {
    stepUpToken: token,
    expiresInSeconds: STEP_UP_TTL_SECONDS,
  };
}

/**
 * Verifies a short-lived step-up token belongs strictly to the authenticated user.
 */
function verifyStepUpToken(
  token,
  expectedUserId,
  { jwtLib = jwt, secret = config.jwtSecret } = {},
) {
  if (!token || typeof token !== "string") {
    throw new AppError("Step-up verification token required", 403, "STEP_UP_REQUIRED");
  }

  let decoded;
  try {
    decoded = jwtLib.verify(token, secret);
  } catch {
    throw new AppError("Step-up verification expired or invalid", 403, "STEP_UP_INVALID");
  }

  if (
    !decoded ||
    decoded.type !== "step_up" ||
    String(decoded.sub) !== String(expectedUserId)
  ) {
    throw new AppError("Step-up verification does not match operator", 403, "STEP_UP_MISMATCH");
  }

  return decoded;
}

/**
 * Updates the user's password after step-up middleware or explicit step-up verification.
 */
async function changePassword(
  userId,
  { newPassword } = {},
  { UserModel = User } = {},
) {
  if (typeof newPassword !== "string" || newPassword.length < MIN_PASSWORD_LENGTH) {
    throw new AppError(
      `New password must be at least ${MIN_PASSWORD_LENGTH} characters`,
      400,
      "WEAK_PASSWORD",
    );
  }

  const user = await UserModel.findById(userId).select("+password authProvider");
  if (!user) {
    throw new AppError("User not found", 404, "USER_NOT_FOUND");
  }

  user.password = newPassword;
  await user.save();

  return { updated: true };
}

module.exports = {
  STEP_UP_TTL_SECONDS,
  MIN_PASSWORD_LENGTH,
  issueStepUpToken,
  verifyStepUpToken,
  changePassword,
};
