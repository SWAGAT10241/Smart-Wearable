const stepUpAuthService = require("../services/stepUpAuthService");
const asyncHandler = require("../utils/asyncHandler");

/**
 * Enforces recent step-up verification via `X-Step-Up-Token` header or inline
 * credentials (`currentPassword` / `totpCode`) before sensitive account edits.
 */
const requireStepUpAuth = asyncHandler(async (req, _res, next) => {
  const headerToken = req.get("x-step-up-token");
  if (headerToken) {
    stepUpAuthService.verifyStepUpToken(headerToken, req.userId);
    return next();
  }

  await stepUpAuthService.issueStepUpToken(req.userId, {
    currentPassword: req.body?.currentPassword,
    totpCode: req.body?.totpCode,
  });

  return next();
});

module.exports = requireStepUpAuth;
