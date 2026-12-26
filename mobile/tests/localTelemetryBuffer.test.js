const test = require("node:test");
const assert = require("node:assert/strict");

test("localTelemetryBuffer enforces 7-day retention and 6-hour / 100-sample emergency export cap", async () => {
  const {
    recordTelemetrySample,
    getBufferStats,
    getEmergencyExportSlice,
  } = await import("../src/lib/localTelemetryBuffer.js");

  const deviceId = "SWAAS-TEST-01";
  const now = Date.now();
  const eightDaysAgo = new Date(now - 8 * 24 * 60 * 60 * 1000).toISOString();
  const tenHoursAgo = new Date(now - 10 * 60 * 60 * 1000).toISOString();

  // Older than 7 days must be pruned automatically
  recordTelemetrySample(deviceId, "vitals", { heartRate: 65, timestamp: eightDaysAgo }, now);
  assert.equal(getBufferStats(deviceId).vitals, 0);

  // Within 7 days but outside 6-hour emergency window: kept locally, excluded from export
  recordTelemetrySample(deviceId, "vitals", { heartRate: 70, timestamp: tenHoursAgo }, now);

  // Push 130 samples inside the preceding 6-hour window
  for (let i = 0; i < 130; i += 1) {
    const ts = new Date(now - (130 - i) * 60 * 1000).toISOString();
    recordTelemetrySample(deviceId, "vitals", { heartRate: 75 + (i % 20), timestamp: ts }, now);
  }

  assert.equal(getBufferStats(deviceId).vitals, 131);

  const exported = getEmergencyExportSlice(deviceId, now);
  assert.equal(exported.vitals.length, 100);
  assert.ok(exported.vitals.every((item) => new Date(item.timestamp).getTime() >= now - 6 * 60 * 60 * 1000));
});
