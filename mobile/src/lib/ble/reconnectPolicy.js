const RECONNECT_DELAYS_MS = [1000, 2000, 4000, 8000, 16000, 30000];
const MAX_RECONNECT_ATTEMPTS = 10;

function getReconnectDelay(attempt, random = Math.random) {
  if (!Number.isInteger(attempt) || attempt < 0) {
    throw new RangeError("Reconnect attempt must be a non-negative integer.");
  }
  if (attempt >= MAX_RECONNECT_ATTEMPTS) {
    return null;
  }

  const randomValue = random();
  if (!Number.isFinite(randomValue) || randomValue < 0 || randomValue > 1) {
    throw new RangeError("Jitter source must return a number between 0 and 1.");
  }

  const baseDelay =
    RECONNECT_DELAYS_MS[Math.min(attempt, RECONNECT_DELAYS_MS.length - 1)];
  return Math.round(baseDelay * (0.8 + randomValue * 0.4));
}

function getSignalQuality(rssi) {
  if (!Number.isFinite(rssi)) {
    return "unavailable";
  }
  if (rssi >= -60) {
    return "excellent";
  }
  if (rssi >= -70) {
    return "good";
  }
  if (rssi >= -80) {
    return "fair";
  }
  return "weak";
}

module.exports = {
  MAX_RECONNECT_ATTEMPTS,
  getReconnectDelay,
  getSignalQuality,
};
