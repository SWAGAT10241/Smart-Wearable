const mongoose = require("mongoose");
const FallEvent = require("../models/FallEvent");
const AppError = require("../utils/appError");

const ALLOWED_FALL_STATUSES = new Set([
  "detected",
  "confirmed_false_alarm",
  "sos_triggered",
  "resolved",
]);

/**
 * Get fall events belonging to the authenticated user.
 *
 * @param {string} userId
 * @param {string} [deviceId]
 * @returns {Promise<Array>}
 */
async function getFalls(userId, deviceId) {
  const query = { userId };
  if (deviceId) {
    query.deviceId = deviceId.toUpperCase();
  }

  return FallEvent.find(query).sort({ timestamp: -1 }).lean();
}

/**
 * Get latest recorded fall event for user.
 *
 * @param {string} userId
 * @param {string} [deviceId]
 * @returns {Promise<object>}
 */
async function getLatestFall(userId, deviceId) {
  const query = { userId };
  if (deviceId) {
    query.deviceId = deviceId.toUpperCase();
  }

  const event = await FallEvent.findOne(query).sort({ timestamp: -1 }).lean();
  return event || {};
}

/**
 * Update fall event resolution status (e.g., confirmed, false alarm, dismissed).
 *
 * @param {string} userId
 * @param {string} fallId
 * @param {string} status
 * @param {Function} [broadcast]
 * @returns {Promise<object>}
 */
async function updateFallStatus(userId, fallId, status, broadcast = () => {}) {
  if (typeof status !== "string" || !ALLOWED_FALL_STATUSES.has(status)) {
    throw new AppError(
      `status must be one of: ${Array.from(ALLOWED_FALL_STATUSES).join(", ")}`,
      400,
      "VALIDATION_ERROR",
    );
  }

  if (!fallId || !mongoose.Types.ObjectId.isValid(fallId)) {
    throw new AppError("Invalid fall event ID", 400, "INVALID_FALL_ID");
  }

  const event = await FallEvent.findOneAndUpdate(
    {
      _id: fallId,
      userId,
    },
    {
      $set: { status },
    },
    {
      new: true,
      runValidators: true,
    },
  );

  if (!event) {
    throw new AppError("Fall event not found", 404, "FALL_NOT_FOUND");
  }

  broadcast({
    type: "fall_status_update",
    userId: event.userId || userId,
    deviceId: event.deviceId,
    data: event,
  });

  return event;
}

module.exports = {
  getFalls,
  getLatestFall,
  updateFallStatus,
};
