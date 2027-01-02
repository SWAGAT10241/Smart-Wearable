const { validateProductionEnv } = require("../config/env");

describe("Production startup env validation", () => {
  const validEnv = {
    JWT_SECRET: "super-strong-production-secret-2027",
    MONGODB_URI: "mongodb+srv://cluster.trailguard.internal/swaas",
    CLIENT_URLS: "https://www.teaminfinitylabs.tech,https://swaas.teaminfinitylabs.tech",
  };

  test("passes when JWT_SECRET, MONGODB_URI, and CLIENT_URLS are valid", () => {
    expect(() => validateProductionEnv(validEnv)).not.toThrow();
    expect(() =>
      validateProductionEnv({
        ...validEnv,
        MONGODB_URI: "mongodb://h1:27017,h2:27017/swaas?replicaSet=rs0",
      }),
    ).not.toThrow();
  });

  test("throws when JWT_SECRET is weak or uses example/default placeholder", () => {
    expect(() =>
      validateProductionEnv({ ...validEnv, JWT_SECRET: "short" }),
    ).toThrow(/JWT_SECRET/i);
    expect(() =>
      validateProductionEnv({
        ...validEnv,
        JWT_SECRET: "default-dev-secret-change-in-production",
      }),
    ).toThrow(/JWT_SECRET/i);
    expect(() =>
      validateProductionEnv({
        ...validEnv,
        JWT_SECRET: "replace-with-at-least-32-random-bytes",
      }),
    ).toThrow(/JWT_SECRET/i);
  });

  test("throws when MONGODB_URI is missing, malformed, or lacks host list", () => {
    expect(() =>
      validateProductionEnv({ ...validEnv, MONGODB_URI: "" }),
    ).toThrow(/MONGODB_URI/i);
    expect(() =>
      validateProductionEnv({ ...validEnv, MONGODB_URI: "http://not-mongo" }),
    ).toThrow(/MONGODB_URI/i);
    expect(() =>
      validateProductionEnv({ ...validEnv, MONGODB_URI: "mongodb://?" }),
    ).toThrow(/MONGODB_URI/i);
  });

  test("throws when CLIENT_URLS is empty or contains non-exact origins", () => {
    expect(() =>
      validateProductionEnv({ ...validEnv, CLIENT_URLS: "" }),
    ).toThrow(/CLIENT_URLS/i);
    expect(() =>
      validateProductionEnv({ ...validEnv, CLIENT_URLS: "ftp://bad.example" }),
    ).toThrow(/CLIENT_URLS/i);
    expect(() =>
      validateProductionEnv({ ...validEnv, CLIENT_URLS: "https://?" }),
    ).toThrow(/CLIENT_URLS/i);
    expect(() =>
      validateProductionEnv({
        ...validEnv,
        CLIENT_URLS: "https://app.example.com/",
      }),
    ).toThrow(/CLIENT_URLS/i);
    expect(() =>
      validateProductionEnv({
        ...validEnv,
        CLIENT_URLS: "https://user:pass@app.example.com",
      }),
    ).toThrow(/CLIENT_URLS/i);
    expect(() =>
      validateProductionEnv({
        ...validEnv,
        CLIENT_URLS: "https://app.example.com/path",
      }),
    ).toThrow(/CLIENT_URLS/i);
  });
});
