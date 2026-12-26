const {
  redactPayload,
  buildBulkNdjson,
  createSearchSinkService,
} = require("../services/searchSinkService");
const { OutboxRelay } = require("../services/outboxEventService");
const { CircuitBreaker, CIRCUIT_STATE } = require("../utils/circuitBreaker");

describe("searchSinkService (Phase 3 async log/search sink)", () => {
  test("redacts sensitive health, location, and credential fields recursively", () => {
    const cleaned = redactPayload({
      status: "active",
      heartRate: 142,
      latitude: 28.6139,
      nested: {
        token: "abc-secret",
        phoneNumber: "+911234567890",
        note: "safe-note",
      },
    });

    expect(cleaned).toEqual({
      status: "active",
      heartRate: "[REDACTED]",
      latitude: "[REDACTED]",
      nested: {
        token: "[REDACTED]",
        phoneNumber: "[REDACTED]",
        note: "safe-note",
      },
    });
  });

  test("formats NDJSON bulk payload and flushes safely through OutboxRelay", async () => {
    const calls = [];
    const fetchFn = jest.fn(async (url, opts) => {
      calls.push({ url, opts });
      return { ok: true, status: 200 };
    });

    const sink = createSearchSinkService({
      endpoint: "https://search.internal/_bulk",
      indexName: "swaas-audit",
      apiKey: "sink-key",
      format: "ndjson",
      fetchFn,
    });

    const relay = new OutboxRelay();
    relay.enqueue({
      aggregateType: "emergency",
      aggregateId: "sess-1",
      eventType: "session_created",
      payload: { severity: "high", latitude: 12.97, heartRate: 130 },
    });

    const result = await relay.flush(sink.createOutboxPublisher());
    expect(result).toEqual({ published: 1, retried: 0, skipped: 0 });
    expect(calls).toHaveLength(1);
    expect(calls[0].opts.headers["Content-Type"]).toBe("application/x-ndjson");
    expect(calls[0].opts.headers.Authorization).toBe("Bearer sink-key");
    expect(calls[0].opts.body).toContain('"_index":"swaas-audit"');
    expect(calls[0].opts.body).toContain('"latitude":"[REDACTED]"');
    expect(calls[0].opts.body).toContain('"heartRate":"[REDACTED]"');
    expect(calls[0].opts.body).toContain('"severity":"high"');
  });

  test("opens circuit breaker on repeated sink failures so SWAAS stays isolated", async () => {
    const fetchFn = jest.fn(async () => ({ ok: false, status: 503 }));
    const breaker = new CircuitBreaker({
      name: "search_sink_test",
      failureThreshold: 2,
      resetTimeoutMs: 60000,
    });
    const sink = createSearchSinkService({
      endpoint: "https://search.internal/_bulk",
      fetchFn,
      breaker,
    });

    const sampleEvent = {
      eventId: "evt-1",
      aggregateType: "audit",
      aggregateId: "a-1",
      eventType: "access",
      createdAt: new Date().toISOString(),
      payload: {},
    };

    await expect(sink.publishBatch([sampleEvent])).rejects.toThrow("HTTP 503");
    await expect(sink.publishBatch([sampleEvent])).rejects.toThrow("HTTP 503");
    expect(sink.getStatus().breaker.state).toBe(CIRCUIT_STATE.OPEN);
    await expect(sink.publishBatch([sampleEvent])).rejects.toThrow(
      "Service is temporarily unavailable",
    );
    expect(fetchFn).toHaveBeenCalledTimes(2);
  });

  test("skips cleanly when SEARCH_SINK_URL is unconfigured", async () => {
    const sink = createSearchSinkService({ endpoint: "" });
    expect(sink.isConfigured()).toBe(false);
    expect(await sink.publishBatch([{ eventId: "1" }])).toEqual({
      sent: 0,
      skipped: true,
      reason: "unconfigured",
    });
    expect(buildBulkNdjson([], "swaas-events")).toBe("\n");
  });
});
