const {
  createOutboxEvent,
  computeRetryDelayMs,
  OutboxRelay,
  OutboxPoolManager,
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

  it("dispatches critical SOS jobs ahead of normal and low-priority jobs with FIFO tie-breaking", async () => {
    const relay = new OutboxRelay();
    const t0 = 1_700_000_000_000;

    relay.enqueue({
      eventId: "low-1",
      aggregateType: "Vitals",
      aggregateId: "TG-01",
      eventType: "vitals.recorded",
      now: t0,
    });
    relay.enqueue({
      eventId: "normal-1",
      aggregateType: "User",
      aggregateId: "U-1",
      eventType: "profile.updated",
      now: t0 + 1,
    });
    relay.enqueue({
      eventId: "high-1",
      aggregateType: "Device",
      aggregateId: "TG-01",
      eventType: "battery.alert",
      now: t0 + 2,
    });
    relay.enqueue({
      eventId: "crit-1",
      aggregateType: "EmergencySession",
      aggregateId: "S-1",
      eventType: "sos.triggered",
      now: t0 + 3,
    });
    relay.enqueue({
      eventId: "crit-2",
      aggregateType: "EmergencySession",
      aggregateId: "S-2",
      eventType: "custom.event",
      priority: "critical",
      now: t0 + 4,
    });

    const order = [];
    const result = await relay.flush(
      async (evt) => {
        order.push(evt.eventId);
      },
      { now: t0 + 10 },
    );

    expect(result).toEqual({ published: 5, retried: 0, skipped: 0 });
    expect(order).toEqual(["crit-1", "crit-2", "high-1", "normal-1", "low-1"]);
  });

  it("bounds simultaneous worker execution with maxConcurrent", async () => {
    const relay = new OutboxRelay({ maxConcurrent: 2 });
    const t0 = 1_700_000_000_000;

    for (let i = 1; i <= 5; i += 1) {
      relay.enqueue({
        eventId: `job-${i}`,
        aggregateType: "EmergencySession",
        aggregateId: `S-${i}`,
        eventType: "session.notify",
        now: t0 + i,
      });
    }

    let inFlight = 0;
    let peakInFlight = 0;

    const result = await relay.flush(
      async () => {
        inFlight += 1;
        peakInFlight = Math.max(peakInFlight, inFlight);
        await new Promise((resolve) => setTimeout(resolve, 15));
        inFlight -= 1;
      },
      { now: t0 + 10 },
    );

    expect(result).toEqual({ published: 5, retried: 0, skipped: 0 });
    expect(peakInFlight).toBe(2);
  });

  it("isolates critical/high jobs from slow low-priority jobs via OutboxPoolManager", async () => {
    const manager = new OutboxPoolManager({
      criticalConcurrency: 2,
      standardConcurrency: 1,
      lowConcurrency: 1,
    });
    const t0 = 1_700_000_000_000;

    const slowPush = manager.enqueue({
      eventId: "low-slow-1",
      aggregateType: "Vitals",
      aggregateId: "SWAAS-01",
      eventType: "vitals.archive",
      now: t0,
    });
    const fastPush = manager.enqueue({
      eventId: "sos-fast-1",
      aggregateType: "EmergencySession",
      aggregateId: "S-9",
      eventType: "sos.triggered",
      now: t0 + 1,
    });

    expect(slowPush.pool).toBe("low");
    expect(fastPush.pool).toBe("critical");

    const completed = [];
    const results = await manager.flushAll(
      async (evt) => {
        if (evt.eventId === "low-slow-1") {
          await new Promise((resolve) => setTimeout(resolve, 40));
        }
        completed.push(evt.eventId);
      },
      { now: t0 + 10 },
    );

    expect(results.critical.published).toBe(1);
    expect(results.low.published).toBe(1);
    expect(completed[0]).toBe("sos-fast-1");
  });

  it("exposes oldestPendingAgeMs and lag status gauges on OutboxRelay and OutboxPoolManager", async () => {
    const manager = new OutboxPoolManager();
    const t0 = 1_700_000_000_000;

    expect(manager.getMetrics(t0)).toMatchObject({
      totalPending: 0,
      maxPendingAgeMs: 0,
      totalDeadLetters: 0,
      isLagging: false,
    });

    manager.enqueue({
      eventId: "sos-lag-1",
      aggregateType: "EmergencySession",
      aggregateId: "S-LAG",
      eventType: "sos.triggered",
      now: t0,
    });
    manager.enqueue({
      eventId: "telemetry-lag-2",
      aggregateType: "Vitals",
      aggregateId: "S-LAG",
      eventType: "vitals.archive",
      now: t0 + 10_000,
    });

    const metrics = manager.getMetrics(t0 + 45_000, { lagThresholdMs: 30_000 });
    expect(metrics.totalPending).toBe(2);
    expect(metrics.critical.oldestPendingAgeMs).toBe(45_000);
    expect(metrics.low.oldestPendingAgeMs).toBe(35_000);
    expect(metrics.maxPendingAgeMs).toBe(45_000);
    expect(metrics.isLagging).toBe(true);
  });
});
