const EventEmitter = require("events");
const {
  latencyMetricsMiddleware,
  getLatencySnapshot,
  recordLatency,
  resetLatencyMetrics,
  MAX_SAMPLES,
} = require("../middleware/latencyMetrics");

describe("latencyMetrics middleware", () => {
  beforeEach(() => {
    resetLatencyMetrics();
  });

  test("computes p50, p95, p99 and tracks 5xx error counts", () => {
    for (let i = 1; i <= 100; i += 1) {
      recordLatency(i, i >= 99 ? 500 : 200);
    }

    const snapshot = getLatencySnapshot();
    expect(snapshot).toEqual({
      sampleCount: 100,
      totalRequests: 100,
      serverErrors: 2,
      p50Ms: 50,
      p95Ms: 95,
      p99Ms: 99,
    });
  });

  test("caps stored sample buffer at MAX_SAMPLES", () => {
    for (let i = 0; i < MAX_SAMPLES + 50; i += 1) {
      recordLatency(10, 200);
    }

    const snapshot = getLatencySnapshot();
    expect(snapshot.sampleCount).toBe(MAX_SAMPLES);
    expect(snapshot.totalRequests).toBe(MAX_SAMPLES + 50);
  });

  test("excludes health probes and records normal API requests on finish", () => {
    const next = jest.fn();

    const healthRes = new EventEmitter();
    healthRes.statusCode = 200;
    latencyMetricsMiddleware({ path: "/api/health" }, healthRes, next);
    healthRes.emit("finish");
    expect(getLatencySnapshot().totalRequests).toBe(0);

    const apiRes = new EventEmitter();
    apiRes.statusCode = 200;
    latencyMetricsMiddleware({ path: "/api/devices" }, apiRes, next);
    apiRes.emit("finish");
    expect(getLatencySnapshot().totalRequests).toBe(1);
    expect(next).toHaveBeenCalledTimes(2);
  });
});
