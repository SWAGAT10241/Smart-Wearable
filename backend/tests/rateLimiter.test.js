const express = require("express");
const request = require("supertest");
const { createLimiter, createRedisRateLimitStore } = require("../middleware/rateLimiter");

describe("Rate Limiter Middleware", () => {
  it("allows requests under the threshold", async () => {
    const app = express();
    const testLimiter = createLimiter({
      windowMs: 60 * 1000,
      limit: 5,
      skip: () => false, // explicitly enable for testing
    });

    app.get("/test", testLimiter, (req, res) => {
      res.status(200).json({ ok: true });
    });

    for (let i = 0; i < 5; i++) {
      const res = await request(app).get("/test");
      expect(res.status).toBe(200);
      expect(res.body.ok).toBe(true);
    }
  });

  it("blocks requests that exceed the limit with 429 Too Many Requests", async () => {
    const app = express();
    const testLimiter = createLimiter({
      windowMs: 60 * 1000,
      limit: 2,
      skip: () => false,
      message: { success: false, error: "Limit reached" },
    });

    app.get("/limited", testLimiter, (req, res) => {
      res.status(200).json({ ok: true });
    });

    await request(app).get("/limited");
    await request(app).get("/limited");

    const third = await request(app).get("/limited");
    expect(third.status).toBe(429);
    expect(third.body.error).toBe("Limit reached");
  });

  it("shares rate-limit counts via createRedisRateLimitStore adapter", async () => {
    const counts = new Map();
    const fakeRedis = {
      async incrWithExpiry(key, windowMs) {
        const next = (counts.get(key) || 0) + 1;
        counts.set(key, next);
        return { totalHits: next, resetTime: new Date(Date.now() + windowMs) };
      },
      async decr(key) {
        counts.set(key, Math.max(0, (counts.get(key) || 1) - 1));
      },
      async del(key) {
        counts.delete(key);
      },
    };

    const store = createRedisRateLimitStore(fakeRedis, {
      prefix: "swaas:rl:",
      windowMs: 60000,
    });
    const app = express();
    app.get(
      "/shared",
      createLimiter({
        windowMs: 60000,
        limit: 2,
        skip: () => false,
        store,
      }),
      (req, res) => res.status(200).json({ ok: true }),
    );

    expect((await request(app).get("/shared")).status).toBe(200);
    expect((await request(app).get("/shared")).status).toBe(200);
    expect((await request(app).get("/shared")).status).toBe(429);
  });
});
