const {
  createOutboxEvent,
  computeRetryDelayMs,
  OutboxRelay,
  RETRY_MAX_MS,
} = require("../services/outboxEventService");

describe("Transactional Outbox Service (Polyglot Persistence)", () => {
  it("creates validated idempotent outbox envelopes and rejects invalid inputs", () => {
    const evt = createOutboxEvent({
      eventId: "evt-100",
      aggregateType: "EmergencySession",
      aggregateId: "sess-1",
      eventType: "session.created",
      payload: { severity: "high" },
      now: 1_700_000_000_000,
    });

    expect(evt.eventId).toBe("evt-100");
    expect(evt.status).toBe("pending");
    expect(evt.retryCount).toBe(0);
    expect(evt.payload).toEqual({ severity: "high" });

    expect(() =>
      createOutboxEvent({ aggregateType: "", aggregateId: "x", eventType: "y" }),
    ).toThrow(/aggregateType/);
    expect(() =>
      createOutboxEvent({ aggregateType: "User", aggregateId: "1", eventType: "u", payload: [] }),
    ).toThrow(/plain object/);
  });

  it("flushes events idempotently, retries on downstream outage, and caps exponential backoff", async () => {
    const relay = new OutboxRelay({ maxRetries: 2 });
    const t0 = 1_700_000_000_000;

    relay.enqueue({
      eventId: "evt-1",
      aggregateType: "Vitals",
      aggregateId: "TG-01",
      eventType: "vitals.recorded",
      payload: { heartRate: 78 },
      now: t0,
    });
    // Duplicate enqueue with identical eventId must be ignored
    relay.enqueue({
      eventId: "evt-1",
      aggregateType: "Vitals",
      aggregateId: "TG-01",
      eventType: "vitals.recorded",
      payload: { heartRate: 99 },
      now: t0,
    });

    // Simulate TimescaleDB outage on first attempt
    const first = await relay.flush(
      async () => {
        throw new Error("TimescaleDB unavailable");
      },
      { now: t0 },
    );
    expect(first).toEqual({ published: 0, retried: 1, skipped: 0 });
    expect(relay.store.getAll()[0].status).toBe("pending");

    // Before backoff expires, nothing should retry
    const tooSoon = await relay.flush(async () => {}, { now: t0 + 100 });
    expect(tooSoon).toEqual({ published: 0, retried: 0, skipped: 0 });

    // Once backoff elapses, event delivers cleanly
    const delivered = [];
    const second = await relay.flush(
      async (evt) => {
        delivered.push(evt);
      },
      { now: t0 + 1500 },
    );
    expect(second).toEqual({ published: 1, retried: 0, skipped: 0 });
    expect(delivered).toHaveLength(1);
    expect(delivered[0].payload.heartRate).toBe(78);
    expect(relay.store.getAll()[0].status).toBe("published");

    expect(computeRetryDelayMs(0)).toBe(1000);
    expect(computeRetryDelayMs(20)).toBe(RETRY_MAX_MS);
  });
});
