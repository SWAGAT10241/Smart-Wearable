const { CircuitBreaker, CIRCUIT_STATE } = require("../utils/circuitBreaker");

describe("CircuitBreaker", () => {
  test("opens after threshold failures and fails fast with 503 CIRCUIT_OPEN", async () => {
    let now = 1000;
    const breaker = new CircuitBreaker({
      name: "sms",
      failureThreshold: 2,
      resetTimeoutMs: 5000,
      nowFn: () => now,
    });

    const failing = async () => {
      throw new Error("Upstream timeout");
    };

    await expect(breaker.execute(failing)).rejects.toThrow("Upstream timeout");
    expect(breaker.getState()).toBe(CIRCUIT_STATE.CLOSED);

    await expect(breaker.execute(failing)).rejects.toThrow("Upstream timeout");
    expect(breaker.getState()).toBe(CIRCUIT_STATE.OPEN);

    await expect(breaker.execute(async () => "ok")).rejects.toMatchObject({
      statusCode: 503,
      code: "CIRCUIT_OPEN",
    });

    now += 5000;
    expect(breaker.getState()).toBe(CIRCUIT_STATE.HALF_OPEN);

    const recovered = await breaker.execute(async () => "sent");
    expect(recovered).toBe("sent");
    expect(breaker.getState()).toBe(CIRCUIT_STATE.CLOSED);
    expect(breaker.getSnapshot().failureCount).toBe(0);
  });

  test("re-opens immediately if a HALF_OPEN probe fails", async () => {
    let now = 0;
    const breaker = new CircuitBreaker({
      name: "whatsapp",
      failureThreshold: 1,
      resetTimeoutMs: 2000,
      nowFn: () => now,
    });

    await expect(
      breaker.execute(async () => {
        throw new Error("Down");
      }),
    ).rejects.toThrow("Down");
    expect(breaker.getState()).toBe(CIRCUIT_STATE.OPEN);

    now += 2000;
    expect(breaker.getState()).toBe(CIRCUIT_STATE.HALF_OPEN);

    await expect(
      breaker.execute(async () => {
        throw new Error("Still down");
      }),
    ).rejects.toThrow("Still down");
    expect(breaker.getState()).toBe(CIRCUIT_STATE.OPEN);
  });
});
