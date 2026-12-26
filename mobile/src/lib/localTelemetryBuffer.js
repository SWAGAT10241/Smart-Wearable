const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
const EMERGENCY_WINDOW_MS = 6 * 60 * 60 * 1000;
const MAX_SAMPLES_PER_KIND = 500;
const MAX_EMERGENCY_EXPORT_PER_KIND = 100;

/**
 * Local-first 7-day rolling telemetry ring buffer for mobile companion devices.
 * Keeps continuous vitals, environment, and GPS coordinates on-device so they are
 * only uploaded during emergencies or explicit user-approved history requests.
 */
const deviceBuffers = new Map();

function ensureDeviceBuffer(deviceId) {
  const key = String(deviceId || "").trim().toUpperCase();
  if (!key) return null;

  if (!deviceBuffers.has(key)) {
    deviceBuffers.set(key, {
      vitals: [],
      environment: [],
      locations: [],
    });
  }
  return deviceBuffers.get(key);
}

function pruneOlderThanSevenDays(entries, nowMs = Date.now()) {
  const cutoff = nowMs - SEVEN_DAYS_MS;
  return entries
    .filter((entry) => {
      const ts = new Date(entry?.timestamp || 0).getTime();
      return Number.isFinite(ts) && ts >= cutoff;
    })
    .slice(-MAX_SAMPLES_PER_KIND);
}

export function recordTelemetrySample(deviceId, kind, sample, nowMs = Date.now()) {
  const buffer = ensureDeviceBuffer(deviceId);
  if (!buffer || !["vitals", "environment", "locations"].includes(kind)) {
    return;
  }
  if (!sample || typeof sample !== "object") return;

  const entry = {
    ...sample,
    timestamp: sample.timestamp || new Date(nowMs).toISOString(),
  };

  buffer[kind] = pruneOlderThanSevenDays([...buffer[kind], entry], nowMs);
}

export function getWindowSlice(deviceId, windowStart, windowEnd) {
  const buffer = ensureDeviceBuffer(deviceId);
  if (!buffer) {
    return { vitals: [], environment: [], locations: [] };
  }

  const startMs = new Date(windowStart).getTime();
  const endMs = new Date(windowEnd).getTime();

  const filterSlice = (arr) =>
    pruneOlderThanSevenDays(arr).filter((entry) => {
      const ts = new Date(entry.timestamp).getTime();
      return Number.isFinite(ts) && ts >= startMs && ts <= endMs;
    });

  return {
    vitals: filterSlice(buffer.vitals),
    environment: filterSlice(buffer.environment),
    locations: filterSlice(buffer.locations),
  };
}

export function getBufferStats(deviceId) {
  const buffer = ensureDeviceBuffer(deviceId);
  if (!buffer) {
    return { vitals: 0, environment: 0, locations: 0 };
  }
  return {
    vitals: buffer.vitals.length,
    environment: buffer.environment.length,
    locations: buffer.locations.length,
  };
}

/**
 * Returns telemetry strictly bounded to the preceding 6-hour emergency window
 * and capped at 100 readings per sensor type (Invariant 2).
 */
export function getEmergencyExportSlice(deviceId, nowMs = Date.now()) {
  const windowEnd = nowMs;
  const windowStart = nowMs - EMERGENCY_WINDOW_MS;
  const slice = getWindowSlice(deviceId, windowStart, windowEnd);

  return {
    windowStart: new Date(windowStart).toISOString(),
    windowEnd: new Date(windowEnd).toISOString(),
    vitals: slice.vitals.slice(-MAX_EMERGENCY_EXPORT_PER_KIND),
    environment: slice.environment.slice(-MAX_EMERGENCY_EXPORT_PER_KIND),
    locations: slice.locations.slice(-MAX_EMERGENCY_EXPORT_PER_KIND),
  };
}
