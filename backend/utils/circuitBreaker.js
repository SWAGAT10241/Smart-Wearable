const AppError = require("./appError");

const STATE = Object.freeze({
  CLOSED: "CLOSED",
  OPEN: "OPEN",
  HALF_OPEN: "HALF_OPEN",
});

/**
 * Lightweight zero-dependency circuit breaker for external I/O calls
 * (e.g., Twilio SMS/WhatsApp, external HTTP providers).
 */
class CircuitBreaker {
  constructor({
    name = "external",
    failureThreshold = 5,
    resetTimeoutMs = 30000,
    nowFn = () => Date.now(),
  } = {}) {
    this.name = name;
    this.failureThreshold = Math.max(1, Number(failureThreshold) || 5);
    this.resetTimeoutMs = Math.max(1000, Number(resetTimeoutMs) || 30000);
    this.nowFn = nowFn;

    this.state = STATE.CLOSED;
    this.failureCount = 0;
    this.openedAt = null;
  }

  getState() {
    if (
      this.state === STATE.OPEN &&
      this.openedAt !== null &&
      this.nowFn() - this.openedAt >= this.resetTimeoutMs
    ) {
      this.state = STATE.HALF_OPEN;
    }
    return this.state;
  }

  getSnapshot() {
    return {
      name: this.name,
      state: this.getState(),
      failureCount: this.failureCount,
      failureThreshold: this.failureThreshold,
      resetTimeoutMs: this.resetTimeoutMs,
    };
  }

  reset() {
    this.state = STATE.CLOSED;
    this.failureCount = 0;
    this.openedAt = null;
  }

  _recordSuccess() {
    this.reset();
  }

  _recordFailure() {
    this.failureCount += 1;
    if (this.state === STATE.HALF_OPEN || this.failureCount >= this.failureThreshold) {
      this.state = STATE.OPEN;
      this.openedAt = this.nowFn();
    }
  }

  async execute(fn) {
    const currentState = this.getState();
    if (currentState === STATE.OPEN) {
      throw new AppError(
        "Service is temporarily unavailable. Please try again shortly.",
        503,
        "CIRCUIT_OPEN",
      );
    }

    try {
      const result = await fn();
      this._recordSuccess();
      return result;
    } catch (err) {
      this._recordFailure();
      throw err;
    }
  }
}

module.exports = {
  CircuitBreaker,
  CIRCUIT_STATE: STATE,
};
