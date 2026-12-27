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
 * Lists active (unconsumed, unrevoked, unexpired) session families for a user.
 * Never exposes tokenHash or internal database IDs.
 */
async function listActiveSessions(
  userId,
  { now = Date.now(), limit = 50 } = {},
) {
  if (!userId) {
    throw new AppError("userId is required", 400, "VALIDATION_ERROR");
  }

  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 50));
  const docs = await RefreshToken.find({
    userId,
    consumedAt: null,
    revokedAt: null,
    expiresAt: { $gt: new Date(now) },
  })
    .sort({ createdAt: -1 })
    .limit(safeLimit)
    .select("familyId expiresAt createdAt updatedAt -_id")
    .lean();

  return (docs || []).map((doc) => ({
    familyId: doc.familyId,
    createdAt: doc.createdAt || null,
    lastActiveAt: doc.updatedAt || doc.createdAt || null,
    expiresAt: doc.expiresAt || null,
  }));
}

/**
 * Revokes a single session family owned by the specified user.
 */
async function revokeUserSessionFamily(
  userId,
  familyId,
  { now = Date.now() } = {},
) {
  if (!userId) {
    throw new AppError("userId is required", 400, "VALIDATION_ERROR");
  }
  const safeFamilyId = typeof familyId === "string" ? familyId.trim() : "";
  if (!safeFamilyId) {
    throw new AppError("familyId is required", 400, "VALIDATION_ERROR");
  }

  const result = await RefreshToken.updateMany(
    { userId, familyId: safeFamilyId, revokedAt: null },
    { $set: { revokedAt: new Date(now) } },
  );

  if (result && typeof result.matchedCount === "number" && result.matchedCount === 0) {
    throw new AppError("Active session not found", 404, "SESSION_NOT_FOUND");
  }

  return {
    revoked: true,
    familyId: safeFamilyId,
    revokedCount: result?.modifiedCount ?? 0,
  };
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
  listActiveSessions,
  revokeUserSessionFamily,
};
