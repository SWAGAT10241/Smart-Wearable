let sentryClient = null;
let initialized = false;

const REDACTED_HEADERS = new Set([
  "authorization",
  "cookie",
  "x-device-signature",
  "x-device-nonce",
]);

function scrubSentryEvent(event) {
  if (!event || typeof event !== "object") return event;
  const cleaned = { ...event };

  if (cleaned.request && typeof cleaned.request === "object") {
    const req = { ...cleaned.request };
    delete req.data;
    delete req.query_string;
    if (req.headers && typeof req.headers === "object") {
      const safeHeaders = {};
      Object.entries(req.headers).forEach(([key, value]) => {
        if (!REDACTED_HEADERS.has(key.toLowerCase())) {
          safeHeaders[key] = value;
        }
      });
      req.headers = safeHeaders;
    }
    cleaned.request = req;
  }

  delete cleaned.user;
  return cleaned;
}

function initSentry({
  dsn = process.env.SENTRY_DSN || "",
  env = process.env.NODE_ENV || "development",
  sdk = null,
} = {}) {
  const trimmedDsn = String(dsn || "").trim();
  if (!trimmedDsn) {
    return false;
  }

  let client = sdk;
  if (!client) {
    try {
      client = require("@sentry/node");
    } catch {
      return false;
    }
  }

  client.init({
    dsn: trimmedDsn,
    environment: env,
    sendDefaultPii: false,
    beforeSend: scrubSentryEvent,
  });

  sentryClient = client;
  initialized = true;
  return true;
}

function captureException(error, context = {}) {
  if (!initialized || !sentryClient || typeof sentryClient.captureException !== "function") {
    return false;
  }

  sentryClient.captureException(error, {
    extra: context,
  });
  return true;
}

function isSentryEnabled() {
  return initialized;
}

function resetSentryForTest() {
  sentryClient = null;
  initialized = false;
}

module.exports = {
  initSentry,
  captureException,
  isSentryEnabled,
  scrubSentryEvent,
  resetSentryForTest,
};
