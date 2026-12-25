const LocationReading = require("../models/LocationReading");
const AppError = require("../utils/appError");
const { parseHistoryWindow } = require("../utils/historyWindow");

/**
 * Get latest recorded location for user.
 *
 * @param {string} userId
 * @param {string} [deviceId]
 * @returns {Promise<object>}
 */
async function getLatestLocation(userId, deviceId) {
  const query = { userId };
  if (deviceId) {
    query.deviceId = deviceId.toUpperCase();
  }

  const reading = await LocationReading.findOne(query).sort({ timestamp: -1 }).lean();
  return reading || {};
}

/**
 * Get historical location readings for breadcrumb trace.
 *
 * @param {string} userId
 * @param {string} [deviceId]
 * @param {number} hours
 * @returns {Promise<Array>}
 */
async function getLocationHistory(userId, deviceId, windowOrHours = 24) {
  const windowParams =
    windowOrHours && typeof windowOrHours === "object"
      ? windowOrHours
      : { hours: windowOrHours };
  const { since, until } = parseHistoryWindow(windowParams, 24);
  const query = {
    userId,
    timestamp: { $gte: since, $lte: until },
  };

  if (deviceId) {
    query.deviceId = deviceId.toUpperCase();
  }

  return LocationReading.find(query).sort({ timestamp: 1 }).lean();
}

module.exports = {
  getLatestLocation,
  getLocationHistory,
};
