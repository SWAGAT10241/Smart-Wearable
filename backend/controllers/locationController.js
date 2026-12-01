const locationService = require("../services/locationService");
const asyncHandler = require("../utils/asyncHandler");

const getLatest = asyncHandler(async (req, res) => {
  const result = await locationService.getLatestLocation(
    req.userId,
    req.query.deviceId,
  );
  res.json(result);
});

const getHistory = asyncHandler(async (req, res) => {
  const result = await locationService.getLocationHistory(
    req.userId,
    req.query.deviceId,
    { hours: req.query.hours, from: req.query.from, to: req.query.to },
  );
  res.json(result);
});

module.exports = {
  getLatest,
  getHistory,
};
