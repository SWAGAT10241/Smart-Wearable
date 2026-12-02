const LOCAL_RETENTION_DAYS = 7;
const LOCAL_RETENTION_MS = LOCAL_RETENTION_DAYS * 24 * 60 * 60 * 1000;
const EMERGENCY_RETENTION_MS = 6 * 60 * 60 * 1000;
const MAX_EMERGENCY_SAMPLES = 360;
const MAX_LOCAL_HISTORY_SAMPLES = LOCAL_RETENTION_DAYS * 24 * 60;

function finiteOrNull(value) {
  if (value === null || value === undefined || value === "") return null;
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

/**
 * Decode a compact minute-bucket sample array stored in SQLCipher telemetry_minute.
 *
 * @param {Array} sample
 * @returns {object|null}
 */
function decodeTelemetrySample(sample) {
  if (!Array.isArray(sample) || sample.length === 0) {
    return null;
  }

  const timestampMs = finiteOrNull(sample[0]);
  if (timestampMs === null || timestampMs <= 0) {
    return null;
  }

  return {
    timestampMs,
    timestamp: new Date(timestampMs).toISOString(),
    avgAccelG: finiteOrNull(sample[1]),
    maxAccelG: finiteOrNull(sample[2]),
    postureAngle: finiteOrNull(sample[3]),
    heartRate: finiteOrNull(sample[4]),
    spo2: finiteOrNull(sample[5]),
    temperature: finiteOrNull(sample[6]),
    batteryLevel: finiteOrNull(sample[7]),
    latitude: finiteOrNull(sample[8]),
    longitude: finiteOrNull(sample[9]),
    altitude: finiteOrNull(sample[10]),
    humidity: finiteOrNull(sample[11]),
  };
}

/**
 * Split decoded minute-bucket samples into vitals, environment, and location feeds
 * within [sinceMs, untilMs].
 *
 * @param {Array<Array>} rawSamples
 * @param {number} sinceMs
 * @param {number} [untilMs=Date.now()]
 * @returns {{ vitals: Array, environment: Array, locations: Array, sampleCount: number }}
 */
function splitTelemetrySeries(rawSamples = [], sinceMs = 0, untilMs = Date.now()) {
  const vitals = [];
  const environment = [];
  const locations = [];
  let sampleCount = 0;

  if (!Array.isArray(rawSamples)) {
    return { vitals, environment, locations, sampleCount };
  }

  for (const raw of rawSamples) {
    const decoded = decodeTelemetrySample(raw);
    if (!decoded) continue;
    if (decoded.timestampMs < sinceMs || decoded.timestampMs > untilMs) continue;

    sampleCount += 1;

    if (decoded.heartRate !== null || decoded.spo2 !== null) {
      vitals.push({
        id: `local-v-${decoded.timestampMs}`,
        source: "local",
        heartRate: decoded.heartRate,
        spo2: decoded.spo2,
        batteryLevel: decoded.batteryLevel,
        timestamp: decoded.timestamp,
      });
    }

    if (decoded.temperature !== null || decoded.humidity !== null) {
      environment.push({
        id: `local-e-${decoded.timestampMs}`,
        source: "local",
        temperature: decoded.temperature,
        humidity: decoded.humidity,
        timestamp: decoded.timestamp,
      });
    }

    if (decoded.latitude !== null && decoded.longitude !== null) {
      locations.push({
        id: `local-l-${decoded.timestampMs}`,
        source: "local",
        latitude: decoded.latitude,
        longitude: decoded.longitude,
        altitude: decoded.altitude,
        timestamp: decoded.timestamp,
      });
    }
  }

  return { vitals, environment, locations, sampleCount };
}

function toValidTimestampMs(value) {
  if (value === null || value === undefined || value === "") {
    return null;
  }
  const ms = new Date(value).getTime();
  return Number.isFinite(ms) ? ms : null;
}

/**
 * Merge local-first encrypted samples with cloud history without duplicates.
 * Preserves cloud items verbatim when no local samples exist.
 *
 * @param {Array} localList
 * @param {Array} cloudList
 * @returns {Array}
 */
function mergeLocalAndCloudSeries(localList = [], cloudList = []) {
  const safeLocal = Array.isArray(localList) ? localList : [];
  const safeCloud = Array.isArray(cloudList) ? cloudList : [];

  if (safeLocal.length === 0) {
    return safeCloud;
  }
  if (safeCloud.length === 0) {
    return safeLocal;
  }

  const seenTimestamps = new Set();
  const merged = [];

  for (const item of safeLocal) {
    const ms = toValidTimestampMs(item?.timestamp);
    if (ms !== null) {
      seenTimestamps.add(new Date(ms).toISOString());
    }
    merged.push(item);
  }

  for (const item of safeCloud) {
    const ms = toValidTimestampMs(item?.timestamp);
    if (ms !== null) {
      const tsKey = new Date(ms).toISOString();
      if (seenTimestamps.has(tsKey)) continue;
      seenTimestamps.add(tsKey);
    }
    merged.push(item);
  }

  return merged.sort((a, b) => {
    const aMs = toValidTimestampMs(a?.timestamp) ?? 0;
    const bMs = toValidTimestampMs(b?.timestamp) ?? 0;
    return aMs - bMs;
  });
}

module.exports = {
  LOCAL_RETENTION_DAYS,
  LOCAL_RETENTION_MS,
  EMERGENCY_RETENTION_MS,
  MAX_EMERGENCY_SAMPLES,
  MAX_LOCAL_HISTORY_SAMPLES,
  decodeTelemetrySample,
  splitTelemetrySeries,
  mergeLocalAndCloudSeries,
};
