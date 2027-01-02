const { shouldSkipApiLimiter } = require("../middleware/rateLimiter");

describe("Rate limiter emergency priority (load shedding)", () => {
  test("exempts emergency SOS paths and health probes from global apiLimiter", () => {
    expect(shouldSkipApiLimiter({ method: "POST", path: "/emergency/sessions" }, false)).toBe(true);
    expect(shouldSkipApiLimiter({ method: "GET", path: "/emergency/sessions/active" }, false)).toBe(true);
    expect(shouldSkipApiLimiter({ method: "POST", path: "/device/readings" }, false)).toBe(true);
    expect(shouldSkipApiLimiter({ method: "GET", path: "/livez" }, false)).toBe(true);
  });

  test("does not exempt unauthenticated /emergency/ws-ticket/verify from rate limiting", () => {
    expect(
      shouldSkipApiLimiter({ method: "POST", path: "/emergency/ws-ticket/verify" }, false),
    ).toBe(false);
  });

  test("applies global apiLimiter to standard dashboard and analytics routes outside test mode", () => {
    expect(shouldSkipApiLimiter({ method: "GET", path: "/telemetry/history" }, false)).toBe(false);
    expect(shouldSkipApiLimiter({ method: "GET", path: "/analytics/summary" }, false)).toBe(false);
  });
});
