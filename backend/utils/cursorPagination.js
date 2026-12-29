const mongoose = require("mongoose");

const DEFAULT_LIMIT = 50;
const MAX_LIMIT = 200;

function normalizeLimit(limit, fallback = DEFAULT_LIMIT) {
  const parsed = Number.parseInt(limit, 10);
  if (!Number.isFinite(parsed) || parsed < 1) return fallback;
  return Math.min(MAX_LIMIT, parsed);
}

/**
 * Encodes a stable `(timestamp, id)` keyset cursor as URL-safe Base64URL JSON.
 */
function encodeCursor({ timestamp, id } = {}) {
  if (!timestamp || !id) {
    throw new Error("Cursor requires both timestamp and id");
  }
  const iso = timestamp instanceof Date ? timestamp.toISOString() : new Date(timestamp).toISOString();
  const payload = JSON.stringify({ t: iso, id: String(id) });
  return Buffer.from(payload, "utf8").toString("base64url");
}

function decodeCursor(token) {
  if (!token || typeof token !== "string") return null;
  try {
    const raw = Buffer.from(token.trim(), "base64url").toString("utf8");
    const parsed = JSON.parse(raw);
    if (!parsed?.t || !parsed?.id) return null;
    const date = new Date(parsed.t);
    if (Number.isNaN(date.getTime())) return null;
    const id = mongoose.isValidObjectId(parsed.id)
      ? new mongoose.Types.ObjectId(parsed.id)
      : String(parsed.id);
    return { timestamp: date, id };
  } catch {
    return null;
  }
}

/**
 * Builds a descending `(timestamp DESC, _id DESC)` keyset filter avoiding skip/offset drift.
 */
function buildCursorFilter(baseFilter = {}, cursorToken = null, { dateField = "timestamp" } = {}) {
  const decoded = decodeCursor(cursorToken);
  if (!decoded) return { ...baseFilter };

  return {
    ...baseFilter,
    $or: [
      { [dateField]: { $lt: decoded.timestamp } },
      { [dateField]: decoded.timestamp, _id: { $lt: decoded.id } },
    ],
  };
}

/**
 * Slices a `limit + 1` query result into `{ items, nextCursor, hasMore }`.
 */
function formatCursorPage(rows = [], limit = DEFAULT_LIMIT, { dateField = "timestamp" } = {}) {
  const safeLimit = normalizeLimit(limit);
  const hasMore = rows.length > safeLimit;
  const items = hasMore ? rows.slice(0, safeLimit) : rows;
  const tail = items[items.length - 1];
  const nextCursor =
    hasMore && tail?.[dateField] && tail?._id
      ? encodeCursor({ timestamp: tail[dateField], id: tail._id })
      : null;

  return {
    items,
    nextCursor,
    hasMore,
  };
}

module.exports = {
  DEFAULT_LIMIT,
  MAX_LIMIT,
  normalizeLimit,
  encodeCursor,
  decodeCursor,
  buildCursorFilter,
  formatCursorPage,
};
