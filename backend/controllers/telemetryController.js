const telemetryService = require("../services/telemetryService");
const asyncHandler = require("../utils/asyncHandler");

/**
 * Ingest telemetry readings from physical device / LoRa gateway.
 *
 * @param {Function} broadcast - Real-time WebSocket broadcast handler
 */
const ingestReadings = (broadcast) =>
  asyncHandler(async (req, res) => {
    const result = await telemetryService.processReadings(
      { ...req.body, deviceId: req.deviceId },
      broadcast,
      req.device,
    );
    res.status(201).json(result);
  });

const ingestReadingsBatch = (broadcast) =>
  asyncHandler(async (req, res) => {
    const packets = Array.isArray(req.body?.readings)
      ? req.body.readings
      : req.body;
    const result = await telemetryService.processReadingsBatch(
      packets,
      broadcast,
      req.device,
      req.deviceId,
    );
    res.status(201).json(result);
  });

module.exports = {
  ingestReadings,
  ingestReadingsBatch,
};
