function parseBooleanFlag(value, fallback) {
  if (typeof value === "boolean") return value;
  if (typeof value !== "string") return fallback;

  const normalized = value.trim().toLowerCase();
  if (normalized === "true" || normalized === "1" || normalized === "yes" || normalized === "on") {
    return true;
  }
  if (normalized === "false" || normalized === "0" || normalized === "no" || normalized === "off") {
    return false;
  }
  return fallback;
}

function getFeatureFlags(env = process.env) {
  const isProduction = env.NODE_ENV === "production";

  return {
    googleOneTap: parseBooleanFlag(env.FEATURE_GOOGLE_ONE_TAP, true),
    smsAlerts: parseBooleanFlag(env.FEATURE_SMS_ALERTS, true),
    whatsappAlerts: parseBooleanFlag(env.FEATURE_WHATSAPP_ALERTS, true),
    historyPullRequests: parseBooleanFlag(env.FEATURE_HISTORY_PULL_REQUESTS, true),
    blePairing: parseBooleanFlag(env.FEATURE_BLE_PAIRING, true),
    demoSimulator: parseBooleanFlag(env.FEATURE_DEMO_SIMULATOR, !isProduction),
  };
}

function isFeatureEnabled(flagName, env = process.env) {
  const flags = getFeatureFlags(env);
  if (!Object.prototype.hasOwnProperty.call(flags, flagName)) {
    return false;
  }
  return Boolean(flags[flagName]);
}

module.exports = {
  getFeatureFlags,
  isFeatureEnabled,
  parseBooleanFlag,
};
