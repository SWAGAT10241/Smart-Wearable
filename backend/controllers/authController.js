const authService = require("../services/authService");
const googleOneTapService = require("../services/googleOneTapService");
const twoFactorService = require("../services/twoFactorService");
const refreshTokenService = require("../services/refreshTokenService");
const stepUpAuthService = require("../services/stepUpAuthService");
const config = require("../config/env");
const asyncHandler = require("../utils/asyncHandler");

/**
 * Register user controller.
 */
const register = asyncHandler(async (req, res) => {
  const result = await authService.registerUser(req.body);
  res.status(201).json(result);
});

/**
 * Login user controller.
 */
const login = asyncHandler(async (req, res) => {
  const result = await authService.loginUser(req.body);
  res.json(result);
});

/**
 * Expose non-secret public Google OAuth client configuration for GIS One Tap.
 */
const getGoogleConfig = asyncHandler(async (_req, res) => {
  const clientId = config.google.clientId || null;
  res.setHeader("Cache-Control", "public, max-age=60");
  res.json({
    enabled: Boolean(clientId),
    clientId,
  });
});

/**
 * Verify a Google One Tap ID credential token and return session JWT + user.
 */
const googleOneTap = asyncHandler(async (req, res) => {
  const result = await googleOneTapService.authenticateGoogleOneTap(
    req.body?.credential,
  );
  res.json(result);
});

/**
 * Complete profile controller.
 */
const completeProfile = asyncHandler(async (req, res) => {
  const result = await authService.completeProfile(req.userId, req.body);
  res.json(result);
});

/**
 * Get current profile controller.
 */
const getMe = asyncHandler(async (req, res) => {
  const user = await authService.getCurrentUser(req.userId);
  res.json({ user });
});

const setupTwoFactor = asyncHandler(async (req, res) => {
  const result = await twoFactorService.setupTwoFactor(req.userId);
  res.json(result);
});

const enableTwoFactor = asyncHandler(async (req, res) => {
  const result = await twoFactorService.enableTwoFactor(req.userId, req.body?.code);
  res.json(result);
});

const disableTwoFactor = asyncHandler(async (req, res) => {
  const result = await twoFactorService.disableTwoFactor(req.userId, req.body?.code);
  res.json(result);
});

const listSessions = asyncHandler(async (req, res) => {
  const sessions = await refreshTokenService.listActiveSessions(req.userId);
  res.json({ sessions });
});

const revokeSession = asyncHandler(async (req, res) => {
  const result = await refreshTokenService.revokeUserSessionFamily(
    req.userId,
    req.params.familyId,
  );
  res.json(result);
});

const verifyStepUp = asyncHandler(async (req, res) => {
  const result = await stepUpAuthService.issueStepUpToken(req.userId, {
    currentPassword: req.body?.currentPassword,
    totpCode: req.body?.totpCode,
  });
  res.json(result);
});

const changePassword = asyncHandler(async (req, res) => {
  const result = await stepUpAuthService.changePassword(req.userId, {
    newPassword: req.body?.newPassword,
  });
  res.json(result);
});

module.exports = {
  register,
  login,
  getGoogleConfig,
  googleOneTap,
  completeProfile,
  getMe,
  setupTwoFactor,
  enableTwoFactor,
  disableTwoFactor,
  listSessions,
  revokeSession,
  verifyStepUp,
  changePassword,
};
