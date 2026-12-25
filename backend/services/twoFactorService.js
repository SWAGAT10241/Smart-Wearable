const User = require("../models/User");
const AppError = require("../utils/appError");
const {
  generateTotpSecret,
  verifyTotpCode,
  buildOtpAuthUri,
} = require("../utils/totp");

async function setupTwoFactor(userId, { UserModel = User } = {}) {
  const user = await UserModel.findById(userId).select("+twoFactorPendingSecret email twoFactorEnabled");
  if (!user) {
    throw new AppError("User not found", 404, "USER_NOT_FOUND");
  }
  if (user.twoFactorEnabled) {
    throw new AppError("Two-factor authentication is already enabled", 409, "TWO_FACTOR_ALREADY_ENABLED");
  }

  const secret = generateTotpSecret();
  user.twoFactorPendingSecret = secret;
  await user.save();

  return {
    secret,
    otpauthUri: buildOtpAuthUri({
      secret,
      accountName: user.email,
      issuer: "TrailGuard",
    }),
  };
}

async function enableTwoFactor(userId, code, { UserModel = User, timestampMs } = {}) {
  const user = await UserModel.findById(userId).select("+twoFactorPendingSecret +twoFactorSecret twoFactorEnabled");
  if (!user) {
    throw new AppError("User not found", 404, "USER_NOT_FOUND");
  }
  if (!user.twoFactorPendingSecret) {
    throw new AppError("Two-factor setup has not been started", 400, "TWO_FACTOR_SETUP_REQUIRED");
  }
  if (!verifyTotpCode(user.twoFactorPendingSecret, code, { timestampMs })) {
    throw new AppError("Invalid verification code", 400, "INVALID_TOTP_CODE");
  }

  user.twoFactorSecret = user.twoFactorPendingSecret;
  user.twoFactorPendingSecret = null;
  user.twoFactorEnabled = true;
  await user.save();

  return { twoFactorEnabled: true };
}

async function disableTwoFactor(userId, code, { UserModel = User, timestampMs } = {}) {
  const user = await UserModel.findById(userId).select("+twoFactorSecret +twoFactorPendingSecret twoFactorEnabled");
  if (!user) {
    throw new AppError("User not found", 404, "USER_NOT_FOUND");
  }
  if (!user.twoFactorEnabled || !user.twoFactorSecret) {
    throw new AppError("Two-factor authentication is not enabled", 400, "TWO_FACTOR_NOT_ENABLED");
  }
  if (!verifyTotpCode(user.twoFactorSecret, code, { timestampMs })) {
    throw new AppError("Invalid verification code", 400, "INVALID_TOTP_CODE");
  }

  user.twoFactorEnabled = false;
  user.twoFactorSecret = null;
  user.twoFactorPendingSecret = null;
  await user.save();

  return { twoFactorEnabled: false };
}

module.exports = {
  setupTwoFactor,
  enableTwoFactor,
  disableTwoFactor,
};
