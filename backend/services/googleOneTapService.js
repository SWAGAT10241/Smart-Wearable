const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const AppError = require("../utils/appError");
const config = require("../config/env");
const authService = require("./authService");

const GOOGLE_JWKS_URL = "https://www.googleapis.com/oauth2/v3/certs";
const GOOGLE_ISSUERS = ["https://accounts.google.com", "accounts.google.com"];
const DEFAULT_JWKS_TTL_MS = 60 * 60 * 1000;

let jwksCache = {
  keys: [],
  expiresAt: 0,
};

function parseMaxAgeMs(cacheControlHeader) {
  if (!cacheControlHeader || typeof cacheControlHeader !== "string") {
    return DEFAULT_JWKS_TTL_MS;
  }
  const match = cacheControlHeader.match(/max-age=(\d+)/i);
  if (!match) return DEFAULT_JWKS_TTL_MS;
  const seconds = Number(match[1]);
  return Number.isFinite(seconds) && seconds > 0
    ? seconds * 1000
    : DEFAULT_JWKS_TTL_MS;
}

async function fetchGoogleJwks(fetchImpl = globalThis.fetch) {
  if (typeof fetchImpl !== "function") {
    throw new AppError(
      "Fetch API is unavailable for Google key verification",
      500,
      "INTERNAL_SERVER_ERROR",
    );
  }

  const response = await fetchImpl(GOOGLE_JWKS_URL, {
    headers: { Accept: "application/json" },
  });

  if (!response.ok) {
    throw new AppError(
      "Unable to fetch Google signing certificates",
      503,
      "GOOGLE_CERTS_UNAVAILABLE",
    );
  }

  const body = await response.json();
  if (!body || !Array.isArray(body.keys)) {
    throw new AppError(
      "Malformed Google JWKS response",
      502,
      "GOOGLE_CERTS_INVALID",
    );
  }

  const ttlMs = parseMaxAgeMs(response.headers?.get?.("cache-control"));
  return {
    keys: body.keys,
    expiresAt: Date.now() + ttlMs,
  };
}

async function resolvePublicKeyForKid(kid, { jwksLoader, fetchImpl } = {}) {
  if (typeof jwksLoader === "function") {
    const customKeys = await jwksLoader();
    const matched = Array.isArray(customKeys)
      ? customKeys.find((item) => item && item.kid === kid && item.kty === "RSA")
      : null;
    if (!matched) {
      throw new AppError(
        "Unrecognized Google signing key",
        401,
        "INVALID_GOOGLE_TOKEN",
      );
    }
    return crypto.createPublicKey({ key: matched, format: "jwk" });
  }

  const now = Date.now();
  if (jwksCache.expiresAt <= now || jwksCache.keys.length === 0) {
    jwksCache = await fetchGoogleJwks(fetchImpl);
  }

  let matched = jwksCache.keys.find(
    (item) => item && item.kid === kid && item.kty === "RSA",
  );

  // Google rotates signing keys periodically; refresh cache once on unknown kid.
  if (!matched) {
    jwksCache = await fetchGoogleJwks(fetchImpl);
    matched = jwksCache.keys.find(
      (item) => item && item.kid === kid && item.kty === "RSA",
    );
  }

  if (!matched) {
    throw new AppError(
      "Unrecognized Google signing key",
      401,
      "INVALID_GOOGLE_TOKEN",
    );
  }

  return crypto.createPublicKey({ key: matched, format: "jwk" });
}

/**
 * Verify a Google Identity Services ID token (RS256) against Google's JWKS.
 *
 * @param {string} credential - Raw JWT ID token from GIS One Tap
 * @param {object} [options] - Optional overrides for testing
 * @returns {Promise<{sub: string, email: string, name: string}>}
 */
async function verifyGoogleIdToken(credential, options = {}) {
  const clientId = options.clientId ?? config.google.clientId;
  if (!clientId) {
    throw new AppError(
      "Google OAuth is not configured on this server",
      503,
      "GOOGLE_OAUTH_DISABLED",
    );
  }

  if (!credential || typeof credential !== "string" || !credential.trim()) {
    throw new AppError(
      "Google ID credential token is required",
      400,
      "VALIDATION_ERROR",
    );
  }

  const decoded = jwt.decode(credential, { complete: true });
  const header = decoded?.header;
  if (!header || header.alg !== "RS256" || typeof header.kid !== "string" || !header.kid) {
    throw new AppError(
      "Malformed Google ID token header",
      401,
      "INVALID_GOOGLE_TOKEN",
    );
  }

  const publicKey = await resolvePublicKeyForKid(header.kid, options);

  let payload;
  try {
    payload = jwt.verify(credential, publicKey, {
      algorithms: ["RS256"],
      audience: clientId,
      issuer: GOOGLE_ISSUERS,
    });
  } catch {
    throw new AppError(
      "Google credential verification failed",
      401,
      "INVALID_GOOGLE_TOKEN",
    );
  }

  const email = typeof payload?.email === "string" ? payload.email.trim().toLowerCase() : "";
  const sub = typeof payload?.sub === "string" ? payload.sub.trim() : "";

  if (!email || !sub) {
    throw new AppError(
      "Google account identity claims are incomplete",
      401,
      "INVALID_GOOGLE_TOKEN",
    );
  }

  if (payload.email_verified !== true) {
    throw new AppError(
      "Google account email address is not verified",
      401,
      "GOOGLE_EMAIL_UNVERIFIED",
    );
  }

  const name =
    typeof payload.name === "string" && payload.name.trim()
      ? payload.name.trim()
      : email.split("@")[0];

  return { sub, email, name };
}

/**
 * Verify a Google One Tap ID token and sign in or create the TrailGuard user.
 *
 * @param {string} credential
 * @param {object} [options]
 * @returns {Promise<{token: string, user: object}>}
 */
async function authenticateGoogleOneTap(credential, options = {}) {
  const { sub, email, name } = await verifyGoogleIdToken(credential, options);
  const UserModel = options.UserModel || User;

  let user = await UserModel.findOne({
    $or: [{ googleId: sub }, { email }],
  });

  if (!user) {
    user = await UserModel.create({
      googleId: sub,
      username: name,
      email,
      authProvider: "google",
      profileComplete: false,
    });
  } else if (!user.googleId) {
    user.googleId = sub;
    await user.save();
  }

  const token = authService.signToken(user._id);

  return {
    token,
    user: {
      id: user._id,
      username: user.username,
      email: user.email,
      phoneNumber: user.phoneNumber,
      emergencyContactName: user.emergencyContactName,
      emergencyContactPhone: user.emergencyContactPhone,
      height: user.height,
      weight: user.weight,
      authProvider: user.authProvider,
      profileComplete: Boolean(user.profileComplete),
      role: user.role,
    },
  };
}

function resetJwksCache() {
  jwksCache = { keys: [], expiresAt: 0 };
}

module.exports = {
  verifyGoogleIdToken,
  authenticateGoogleOneTap,
  resetJwksCache,
};
