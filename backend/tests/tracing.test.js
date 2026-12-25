const {
  initTracing,
  shutdownTracing,
  isTracingEnabled,
  resetTracingForTest,
} = require("../config/tracing");

describe("config/tracing", () => {
  beforeEach(() => {
    resetTracingForTest();
  });

  test("stays disabled when OTEL_EXPORTER_OTLP_ENDPOINT is unset", async () => {
    expect(initTracing({ endpoint: "" })).toBe(false);
    expect(isTracingEnabled()).toBe(false);
    expect(await shutdownTracing()).toBe(false);
  });

  test("starts and cleanly shuts down OpenTelemetry SDK when configured", async () => {
    const start = jest.fn();
    const shutdown = jest.fn(async () => {});
    const sdkFactory = jest.fn(() => ({ start, shutdown }));

    expect(
      initTracing({
        endpoint: "http://otel-collector:4318",
        serviceName: "trailguard-test",
        sdkFactory,
      }),
    ).toBe(true);
    expect(sdkFactory).toHaveBeenCalledWith({
      endpoint: "http://otel-collector:4318",
      serviceName: "trailguard-test",
    });
    expect(start).toHaveBeenCalledTimes(1);
    expect(isTracingEnabled()).toBe(true);

    expect(await shutdownTracing()).toBe(true);
    expect(shutdown).toHaveBeenCalledTimes(1);
    expect(isTracingEnabled()).toBe(false);
  });
});
