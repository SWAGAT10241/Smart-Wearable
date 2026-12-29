const {
  computePayloadEtag,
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
    ended: false,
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
    end() {
      this.ended = true;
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

  test("coalesces concurrent cache misses (single-flight) and serves X-Cache COALESCED", async () => {
    const store = createMemoryCacheStore();
    const middleware = createResponseCache({ store, ttlMs: 5000 });
    const next = jest.fn();

    const req = { method: "GET", originalUrl: "/api/public/summary" };
    const leaderRes = createMockRes();
    const followerRes1 = createMockRes();
    const followerRes2 = createMockRes();

    await middleware(req, leaderRes, next);
    expect(next).toHaveBeenCalledTimes(1);
    expect(leaderRes.headers["X-Cache"]).toBe("MISS");

    const f1Promise = middleware(req, followerRes1, next);
    const f2Promise = middleware(req, followerRes2, next);

    // Yield to allow followers to register on the in-flight promise.
    await Promise.resolve();
    expect(next).toHaveBeenCalledTimes(1);

    leaderRes.json({ total: 42 });
    await Promise.all([f1Promise, f2Promise]);

    expect(next).toHaveBeenCalledTimes(1);
    expect(followerRes1.headers["X-Cache"]).toBe("COALESCED");
    expect(followerRes1.body).toEqual({ total: 42 });
    expect(followerRes2.headers["X-Cache"]).toBe("COALESCED");
    expect(followerRes2.body).toEqual({ total: 42 });
  });

  test("falls through to next() when the leader fails with non-200 status", async () => {
    const store = createMemoryCacheStore();
    const middleware = createResponseCache({ store, ttlMs: 5000 });
    const next = jest.fn();

    const req = { method: "GET", originalUrl: "/api/public/flaky" };
    const leaderRes = createMockRes();
    const followerRes = createMockRes();

    await middleware(req, leaderRes, next);
    const followerPromise = middleware(req, followerRes, next);
    await Promise.resolve();

    leaderRes.status(503).json({ error: "unavailable" });
    await followerPromise;

    expect(next).toHaveBeenCalledTimes(2);
    expect(followerRes.headers["X-Cache"]).toBe("MISS");
  });

  test("applies negative-only TTL jitter bounded by ttlMs", async () => {
    const seenTtls = [];
    const store = {
      async get() {
        return null;
      },
      async set(_key, _value, ttl) {
        seenTtls.push(ttl);
      },
    };
    const middleware = createResponseCache({
      store,
      ttlMs: 10000,
      jitterRatio: 0.2,
      randomFn: () => 0.5,
    });
    const res = createMockRes();
    await middleware({ method: "GET", originalUrl: "/api/jitter" }, res, jest.fn());
    res.json({ ok: true });
    expect(seenTtls).toEqual([9000]);
  });

  test("sets deterministic ETag headers and returns 304 Not Modified for matching If-None-Match", async () => {
    const store = createMemoryCacheStore();
    const middleware = createResponseCache({ store, ttlMs: 5000 });
    const next = jest.fn();

    const firstRes = createMockRes();
    await middleware({ method: "GET", originalUrl: "/api/etag-demo" }, firstRes, next);
    firstRes.json({ status: "ok", count: 3 });

    const expectedEtag = computePayloadEtag({ status: "ok", count: 3 });
    expect(firstRes.headers.ETag).toBe(expectedEtag);

    const hit304Res = createMockRes();
    await middleware(
      {
        method: "GET",
        originalUrl: "/api/etag-demo",
        headers: { "if-none-match": `W/${expectedEtag}` },
      },
      hit304Res,
      next,
    );
    expect(hit304Res.statusCode).toBe(304);
    expect(hit304Res.ended).toBe(true);
    expect(hit304Res.body).toBeNull();
    expect(hit304Res.headers.ETag).toBe(expectedEtag);
    expect(next).toHaveBeenCalledTimes(1);
  });
});
