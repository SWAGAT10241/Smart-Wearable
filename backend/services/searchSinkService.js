const { CircuitBreaker } = require("../utils/circuitBreaker");

const REDACTED_KEYS = new Set([
  "password",
  "token",
  "refreshtoken",
  "jwt",
  "secret",
  "authorization",
  "ticket",
  "apikey",
  "heartrate",
  "spo2",
  "latitude",
  "longitude",
  "lat",
  "lng",
  "lon",
  "location",
  "gps",
  "coordinates",
  "vitals",
  "biometrics",
  "phonenumber",
  "phone",
  "nonce",
  "signature",
  "privatekey",
]);

const MAX_BATCH_SIZE = 100;

function redactPayload(value, depth = 0) {
  if (depth > 6 || value === null || value === undefined) {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => redactPayload(item, depth + 1));
  }
  if (typeof value !== "object") {
    return value;
  }

  const out = {};
  for (const [key, val] of Object.entries(value)) {
    const normalizedKey = key.toLowerCase().replace(/[_-]/g, "");
    if (REDACTED_KEYS.has(normalizedKey)) {
      out[key] = "[REDACTED]";
    } else {
      out[key] = redactPayload(val, depth + 1);
    }
  }
  return out;
}

function buildBulkNdjson(events, indexName) {
  const lines = [];
  for (const event of events) {
    const meta = {
      index: {
        _index: indexName,
        _id: event.eventId,
      },
    };
    lines.push(JSON.stringify(meta));
    lines.push(JSON.stringify(event));
  }
  return `${lines.join("\n")}\n`;
}

/**
 * Creates a circuit-broken, redacted async search/log sink for Outbox events.
 * Supports Elasticsearch/OpenSearch bulk NDJSON or generic HTTP JSON webhook/Loki endpoints.
 */
function createSearchSinkService({
  endpoint = process.env.SEARCH_SINK_URL || "",
  indexName = process.env.SEARCH_SINK_INDEX || "swaas-events",
  apiKey = process.env.SEARCH_SINK_API_KEY || "",
  format = process.env.SEARCH_SINK_FORMAT || "ndjson",
  timeoutMs = 3000,
  fetchFn = globalThis.fetch,
  breaker = new CircuitBreaker({
    name: "search_sink",
    failureThreshold: 3,
    resetTimeoutMs: 30000,
  }),
} = {}) {
  function isConfigured() {
    return Boolean(endpoint && typeof fetchFn === "function");
  }

  async function publishBatch(events) {
    if (!Array.isArray(events) || events.length === 0) {
      return { sent: 0, skipped: true };
    }
    if (!isConfigured()) {
      return { sent: 0, skipped: true, reason: "unconfigured" };
    }

    const boundedEvents = events.slice(0, MAX_BATCH_SIZE);
    const sanitizedEvents = boundedEvents.map((event) => ({
      eventId: event.eventId,
      aggregateType: event.aggregateType,
      aggregateId: event.aggregateId,
      eventType: event.eventType,
      createdAt: event.createdAt,
      payload: redactPayload(event.payload || {}),
    }));

    return breaker.execute(async () => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      timer.unref?.();

      const isNdjson = format === "ndjson";
      const headers = {
        "Content-Type": isNdjson ? "application/x-ndjson" : "application/json",
      };
      if (apiKey) {
        headers.Authorization = `Bearer ${apiKey}`;
      }

      const body = isNdjson
        ? buildBulkNdjson(sanitizedEvents, indexName)
        : JSON.stringify({ events: sanitizedEvents });

      try {
        const response = await fetchFn(endpoint, {
          method: "POST",
          headers,
          body,
          signal: controller.signal,
        });
        if (!response || !response.ok) {
          throw new Error(`Search sink responded with HTTP ${response?.status || "unknown"}`);
        }
        return { sent: sanitizedEvents.length, skipped: false };
      } finally {
        clearTimeout(timer);
      }
    });
  }

  function createOutboxPublisher() {
    return async function publishOutboxEvent(event) {
      return publishBatch([event]);
    };
  }

  function getStatus() {
    return {
      configured: isConfigured(),
      format,
      indexName,
      breaker: breaker.getSnapshot(),
    };
  }

  return {
    isConfigured,
    publishBatch,
    createOutboxPublisher,
    getStatus,
  };
}

module.exports = {
  redactPayload,
  buildBulkNdjson,
  createSearchSinkService,
};
