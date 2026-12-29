process.env.NODE_ENV = "test";

const { CircuitBreaker, CIRCUIT_STATE } = require("../utils/circuitBreaker");
const { OutboxRelay } = require("../services/outboxEventService");
const { createResponseCache } = require("../middleware/responseCache");

describe("Chaos & Fault-Injection Resilience Tests", () => {
  test("CircuitBreaker survives cascading outage -> OPEN fail-fast -> HALF_OPEN probe failure -> recovery", async () => {
    let now = 1_000_000;
    const breaker = new CircuitBreaker({
      name: "twilio-sos-chaos",
      failureThreshold: 3,
      resetTimeoutMs: 5000,
      nowFn: () => now,
    });

    // 1. Downstream collapses for 3 calls -> opens breaker
    for (let i = 0; i < 3; i += 1) {
      await expect(
        breaker.execute(async () => {
          throw new Error("ETIMEDOUT upstream");
        }),
      ).rejects.toThrow("ETIMEDOUT upstream");
    }
    expect(breaker.getState()).toBe(CIRCUIT_STATE.OPEN);

    // 2. Subsequent call fails fast without touching downstream
    const downstreamSpy = jest.fn(async () => "ok");
    await expect(breaker.execute(downstreamSpy)).rejects.toMatchObject({
      statusCode: 503,
      code: "CIRCUIT_OPEN",
    });
    expect(downstreamSpy).not.toHaveBeenCalled();

    // 3. After cooldown, HALF_OPEN probe still fails -> re-opens immediately
    now += 5000;
    expect(breaker.getState()).toBe(CIRCUIT_STATE.HALF_OPEN);
    await expect(
      breaker.execute(async () => {
        throw new Error("Still degraded");
      }),
    ).rejects.toThrow("Still degraded");
    expect(breaker.getState()).toBe(CIRCUIT_STATE.OPEN);

    // 4. After second cooldown, probe succeeds -> resets cleanly to CLOSED
    now += 5000;
    await expect(breaker.execute(async () => "delivered")).resolves.toBe("delivered");
    expect(breaker.getSnapshot()).toEqual(
      expect.objectContaining({
        state: CIRCUIT_STATE.CLOSED,
        failureCount: 0,
      }),
    );
  });

  test("OutboxRelay enforces backpressure under burst load and isolates poison messages to DLQ", async () => {
    const deadLetters = [];
    const relay = new OutboxRelay({
      maxRetries: 2,
      maxQueueSize: 3,
      maxConcurrent: 2,
      onDeadLetter: (entry) => deadLetters.push(entry),
    });

    const t0 = 1_700_000_000_000;
    relay.enqueue({
      eventId: "poison-1",
      aggregateType: "Device",
      aggregateId: "D-1",
      eventType: "telemetry.sync",
      now: t0,
    });
    relay.enqueue({
      eventId: "sos-1",
      aggregateType: "EmergencySession",
      aggregateId: "S-1",
      eventType: "sos.triggered",
      now: t0 + 1,
    });
    relay.enqueue({
      eventId: "vitals-1",
      aggregateType: "Vitals",
      aggregateId: "D-1",
      eventType: "vitals.recorded",
      now: t0 + 2,
    });

    // Overflow beyond maxQueueSize triggers explicit backpressure
    expect(() =>
      relay.enqueue({
        eventId: "overflow-1",
        aggregateType: "Vitals",
        aggregateId: "D-1",
        eventType: "vitals.recorded",
        now: t0 + 3,
      }),
    ).toThrow(/backpressure/i);

    const published = [];
    const flushFn = async (evt) => {
      if (evt.eventId === "poison-1") {
        throw new Error("Permanent schema mismatch");
      }
      published.push(evt.eventId);
    };

    const first = await relay.flush(flushFn, { now: t0 + 10 });
    expect(first).toEqual({ published: 2, retried: 1, skipped: 0 });
    expect(published).toEqual(["sos-1", "vitals-1"]);
    expect(deadLetters).toHaveLength(0);

    // Retry poison message after backoff -> moves to DLQ without stalling relay
    const second = await relay.flush(flushFn, { now: t0 + 2000 });
    expect(second).toEqual({ published: 0, retried: 1, skipped: 0 });
    expect(deadLetters).toHaveLength(1);
    expect(deadLetters[0].eventId).toBe("poison-1");
    expect(relay.listDeadLetters()).toHaveLength(1);
  });

  test("responseCache releases single-flight coalescing lock on downstream failure (fail-open recovery)", async () => {
    const cache = createResponseCache({ ttlMs: 5000, keyFn: () => "health:chaos" });

    let shouldFail = true;
    const invokeCache = () =>
      new Promise((resolve) => {
        const req = { method: "GET", originalUrl: "/api/chaos" };
        const res = {
          statusCode: 200,
          headers: {},
          setHeader(k, v) {
            this.headers[k] = v;
          },
          status(code) {
            this.statusCode = code;
            return this;
          },
          json(body) {
            resolve({ statusCode: this.statusCode, headers: this.headers, body });
            return this;
          },
        };
        cache(req, res, () => {
          setTimeout(() => {
            if (shouldFail) {
              res.status(503).json({ error: "Upstream unavailable" });
            } else {
              res.status(200).json({ ok: true });
            }
          }, 15);
        });
      });

    // Two simultaneous requests collide during an upstream outage
    const [r1, r2] = await Promise.all([invokeCache(), invokeCache()]);
    expect(r1.statusCode).toBe(503);
    expect(r2.statusCode).toBe(503);

    // Upstream recovers: cache must NOT remain wedged or return stale 503
    shouldFail = false;
    const recovered = await invokeCache();
    expect(recovered.statusCode).toBe(200);
    expect(recovered.body).toEqual({ ok: true });
  });
});
