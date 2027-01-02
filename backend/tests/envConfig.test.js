const { validateProductionEnv } = require("../config/env");

describe("Production startup env validation", () => {
  const validEnv = {
    JWT_SECRET: "super-strong-production-secret-2027",
    MONGODB_URI: "mongodb+srv://cluster.trailguard.internal/swaas",
    CLIENT_URLS: "https://www.teaminfinitylabs.tech,https://swaas.teaminfinitylabs.tech",
  };

  test("passes when JWT_SECRET, MONGODB_URI, and CLIENT_URLS are valid", () => {
    expect(() => validateProductionEnv(validEnv)).not.toThrow();
  });

  test("throws when JWT_SECRET is weak or uses default placeholder", () => {
    expect(() =>
      validateProductionEnv({ ...validEnv, JWT_SECRET: "short" }),
    ).toThrow(/JWT_SECRET/i);
    expect(() =>
      validateProductionEnv({
        ...validEnv,
        JWT_SECRET: "default-dev-secret-change-in-production",
      }),
    ).toThrow(/JWT_SECRET/i);
  });

  test("throws when MONGODB_URI or CLIENT_URLS is missing or malformed", () => {
    expect(() =>
      validateProductionEnv({ ...validEnv, MONGODB_URI: "" }),
    ).toThrow(/MONGODB_URI/i);
    expect(() =>
      validateProductionEnv({ ...validEnv, MONGODB_URI: "http://not-mongo" }),
    ).toThrow(/MONGODB_URI/i);
    expect(() =>
      validateProductionEnv({ ...validEnv, CLIENT_URLS: "" }),
    ).toThrow(/CLIENT_URLS/i);
    expect(() =>
      validateProductionEnv({ ...validEnv, CLIENT_URLS: "ftp://bad.example" }),
    ).toThrow(/CLIENT_URLS/i);
  });
});
