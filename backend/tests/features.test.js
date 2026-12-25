const {
  getFeatureFlags,
  isFeatureEnabled,
  parseBooleanFlag,
} = require("../config/features");

describe("config/features", () => {
  test("parses boolean env values and falls back cleanly on invalid input", () => {
    expect(parseBooleanFlag("true", false)).toBe(true);
    expect(parseBooleanFlag("1", false)).toBe(true);
    expect(parseBooleanFlag("on", false)).toBe(true);
    expect(parseBooleanFlag("false", true)).toBe(false);
    expect(parseBooleanFlag("0", true)).toBe(false);
    expect(parseBooleanFlag("off", true)).toBe(false);
    expect(parseBooleanFlag("maybe", true)).toBe(true);
    expect(parseBooleanFlag(undefined, false)).toBe(false);
  });

  test("disables demoSimulator by default in production and respects env overrides", () => {
    expect(getFeatureFlags({ NODE_ENV: "production" }).demoSimulator).toBe(false);
    expect(getFeatureFlags({ NODE_ENV: "development" }).demoSimulator).toBe(true);
    expect(
      getFeatureFlags({
        NODE_ENV: "production",
        FEATURE_SMS_ALERTS: "false",
        FEATURE_DEMO_SIMULATOR: "true",
      }),
    ).toMatchObject({
      smsAlerts: false,
      demoSimulator: true,
    });
  });

  test("isFeatureEnabled fails closed for unknown flags", () => {
    expect(isFeatureEnabled("nonExistentFlag", {})).toBe(false);
    expect(isFeatureEnabled("smsAlerts", { FEATURE_SMS_ALERTS: "false" })).toBe(false);
    expect(isFeatureEnabled("smsAlerts", { FEATURE_SMS_ALERTS: "true" })).toBe(true);
  });
});
