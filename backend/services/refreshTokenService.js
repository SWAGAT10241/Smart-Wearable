const crypto = require("crypto");
const RefreshToken = require("../models/RefreshToken");
const AppError = require("../utils/AppError");

const DEFAULT_REFRESH_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

function hashRefreshToken(rawToken) {
  return crypto.createHash("sha256").update(String(rawToken)).digest("hex");
}

function generateRawRefreshToken() {
  return crypto.randomBytes(32).toString("base64url");
}

async function issueRefreshToken(
  userId,
  { familyId = crypto.randomUUID(), ttlMs = DEFAULT_REFRESH_TTL_MS, now = Date.now() } = {},
) {
  if (!userId) {
    throw new AppError("userId is required", 400, "VALIDATION_ERROR");
  }

  const rawToken = generateRawRefreshToken();
  const tokenHash = hashRefreshToken(rawToken);
  const expiresAt = new Date(now + ttlMs);

  await RefreshToken.create({
    userId,
    tokenHash,
    familyId,
    expiresAt,
  });

  return {
    refreshToken: rawToken,
    familyId,
    expiresAt,
  };
}

async function revokeRefreshTokenFamily(familyId, { now = Date.now() } = {}) {
  if (!familyId) return;
  await RefreshToken.updateMany(
    { familyId, revokedAt: null },
    { $set: { revokedAt: new Date(now) } },
  );
}

/**
 * Atomically rotates a single-use refresh token.
 * If an already-consumed token is presented again, revokes the entire token family
 * to contain potential token theft.
 */
async function rotateRefreshToken(
  rawToken,
  { ttlMs = DEFAULT_REFRESH_TTL_MS, now = Date.now() } = {},
) {
  if (!rawToken || typeof rawToken !== "string") {
    throw new AppError("Refresh token is required", 401, "INVALID_REFRESH_TOKEN");
  }

  const tokenHash = hashRefreshToken(rawToken);
  const nowDate = new Date(now);

  const consumed = await RefreshToken.findOneAndUpdate(
    {
      tokenHash,
      consumedAt: null,
      revokedAt: null,
      expiresAt: { $gt: nowDate },
    },
    { $set: { consumedAt: nowDate } },
    { new: true },
  );

  if (!consumed) {
    const existing = await RefreshToken.findOne({ tokenHash }).lean();
    if (existing && existing.consumedAt && !existing.revokedAt) {
      await revokeRefreshTokenFamily(existing.familyId, { now });
      throw new AppError(
        "Refresh token reuse detected. Session family revoked.",
        401,
        "REFRESH_TOKEN_REUSED",
      );
    }

    throw new AppError(
      "Refresh token is invalid or expired.",
      401,
      "INVALID_REFRESH_TOKEN",
    );
  }

  const next = await issueRefreshToken(consumed.userId, {
    familyId: consumed.familyId,
    ttlMs,
    now,
  });

  return {
    userId: consumed.userId,
    ...next,
  };
}

module.exports = {
  DEFAULT_REFRESH_TTL_MS,
  hashRefreshToken,
  generateRawRefreshToken,
  issueRefreshToken,
  rotateRefreshToken,
  revokeRefreshTokenFamily,
};
