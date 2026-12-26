const {
  createMemoryCacheStore,
  createRedisCacheStore,
  createResponseCache,
} = require("../middleware/responseCache");

function createMockRes() {
  const headers = {};
  return {
    statusCode: 200,
    headers,
    body: null,
    setHeader(key, value) {
      headers[key] = value;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

describe("responseCache middleware", () => {
  test("caches GET 200 JSON responses and serves X-Cache HIT until TTL expires", async () => {
    let now = 1000;
    const store = createMemoryCacheStore({ maxEntries: 2, nowFn: () => now });
    const middleware = createResponseCache({ store, ttlMs: 5000 });
    const next = jest.fn();

    const req = { method: "GET", originalUrl: "/api/auth/google/config" };
    const res1 = createMockRes();
    await middleware(req, res1, next);
    expect(next).toHaveBeenCalledTimes(1);
    expect(res1.headers["X-Cache"]).toBe("MISS");
    res1.json({ enabled: true });

    const res2 = createMockRes();
    await middleware(req, res2, next);
    expect(next).toHaveBeenCalledTimes(1);
    expect(res2.headers["X-Cache"]).toBe("HIT");
    expect(res2.body).toEqual({ enabled: true });

    now += 5001;
    const res3 = createMockRes();
    await middleware(req, res3, next);
    expect(next).toHaveBeenCalledTimes(2);
    expect(res3.headers["X-Cache"]).toBe("MISS");
  });

  test("bypasses non-GET requests and fails open on store read errors", async () => {
    const brokenStore = {
      async get() {
        throw new Error("Redis down");
      },
      async set() {},
    };
    const middleware = createResponseCache({ store: brokenStore });
    const next = jest.fn();

    await middleware({ method: "POST", originalUrl: "/api/devices" }, createMockRes(), next);
    expect(next).toHaveBeenCalledTimes(1);

    const getRes = createMockRes();
    await middleware({ method: "GET", originalUrl: "/api/config" }, getRes, next);
    expect(next).toHaveBeenCalledTimes(2);
    expect(getRes.headers["X-Cache"]).toBe("MISS");
  });

  test("createRedisCacheStore serializes and namespaces entries for shared Redis caching", async () => {
    const backing = new Map();
    const fakeRedis = {
      async get(key) {
        return backing.get(key) ?? null;
      },
      async set(key, value, ttlMs) {
        backing.set(key, value);
        expect(ttlMs).toBeGreaterThanOrEqual(1000);
      },
    };

    const store = createRedisCacheStore(fakeRedis, { prefix: "swaas:cache:" });
    await store.set("GET:/api/health", { status: "ok" }, 5000);
    expect(backing.has("swaas:cache:GET:/api/health")).toBe(true);
    expect(await store.get("GET:/api/health")).toEqual({ status: "ok" });
    expect(await store.get("GET:/api/missing")).toBeNull();
  });
});
