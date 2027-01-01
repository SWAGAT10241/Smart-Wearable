const express = require("express");
const passport = require("passport");
const authController = require("../controllers/authController");
const authService = require("../services/authService");
const protect = require("../middleware/authMiddleware");
const requireStepUpAuth = require("../middleware/stepUpAuthMiddleware");
const { authLimiter } = require("../middleware/rateLimiter");
const { authBotGuard } = require("../middleware/botProtection");
const config = require("../config/env");

const router = express.Router();

// POST /api/auth/register — local signup
router.post("/register", authLimiter, authBotGuard, authController.register);

// POST /api/auth/login — local login
router.post("/login", authLimiter, authBotGuard, authController.login);

// GET /api/auth/google/config — public GIS One Tap client configuration
router.get("/google/config", authController.getGoogleConfig);

// POST /api/auth/google/one-tap — verify Google One Tap ID token
router.post("/google/one-tap", authLimiter, authController.googleOneTap);

// GET /api/auth/google — start Google OAuth
router.get(
  "/google",
  passport.authenticate("google", {
    scope: ["profile", "email"],
    session: false,
  }),
);

// GET /api/auth/google/callback — Google redirects here
router.get(
  "/google/callback",
  passport.authenticate("google", {
    session: false,
    failureRedirect: "/login-failed",
  }),
  (req, res) => {
    try {
      const token = authService.signToken(req.user._id);
      const destination = req.user.profileComplete
        ? "/dashboard"
        : "/complete-profile";

      const clientUrl = config.clientUrls[0] || "http://localhost:5173";
      res.redirect(
        `${clientUrl}/oauth-success?token=${encodeURIComponent(
          token,
        )}&redirect=${encodeURIComponent(destination)}`,
      );
    } catch (err) {
      console.error("Google OAuth callback error:", err);
      const clientUrl = config.clientUrls[0] || "http://localhost:5173";
      res.redirect(`${clientUrl}/login?error=oauth_failed`);
    }
  },
);

// PATCH /api/auth/complete-profile
router.patch("/complete-profile", protect, authController.completeProfile);

// GET /api/auth/me
router.get("/me", protect, authController.getMe);

// TOTP Two-Factor Authentication enrollment routes
router.post("/2fa/setup", protect, authLimiter, authController.setupTwoFactor);
router.post("/2fa/enable", protect, authLimiter, authController.enableTwoFactor);
router.post("/2fa/disable", protect, authLimiter, authController.disableTwoFactor);

// Active session management (logged-in devices list & revoke)
router.get("/sessions", protect, authLimiter, authController.listSessions);
router.delete("/sessions/:familyId", protect, authLimiter, authController.revokeSession);

// Step-up re-authentication & sensitive credential updates
router.post("/step-up", protect, authLimiter, authController.verifyStepUp);
router.post(
  "/change-password",
  protect,
  authLimiter,
  requireStepUpAuth,
  authController.changePassword,
);

module.exports = router;