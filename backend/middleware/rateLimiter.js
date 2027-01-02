const rateLimit = require("express-rate-limit");
const { ipKeyGenerator } = rateLimit;
const config = require("../config/env");

/**
 * Generates a per-customer rate-limit key when authenticated (`user:<id>`),
 * falling back to express-rate-limit's IPv6-safe `ipKeyGenerator` for anonymous traffic.
 */
function customerKeyGenerator(req) {
  const userId = req?.userId || req?.user?._id || req?.user?.id;
  if (userId) {
    return `user:${String(userId)}`;
  }
  return `ip:${ipKeyGenerator(req?.ip || "0.0.0.0")}`;
}

/**
 * Factory helper for consistent express-rate-limit configuration.
 * Automatically skips rate-limiting during automated testing to avoid flakiness.
 */
function createLimiter(options = {}) {
  return rateLimit({
    standardHeaders: "draft-8",
    legacyHeaders: false,
    skip: () => config.isTest,
    ...options,
  });
}

/**
 * Sheds abusive non-critical /api traffic while keeping emergency dispatch, health probes,
 * and continuous device sensor ingestion on isolated high-priority paths.
 * Public WebSocket ticket verification (/emergency/ws-ticket/verify) stays rate-limited.
 */
function shouldSkipApiLimiter(req, testMode = config.isTest) {
  if (testMode) return true;
  const reqPath = String(req?.path || "");
  if (/^\/emergency\/ws-ticket\/verify\/?$/i.test(reqPath)) return false;
  if (/^\/emergency(\/|$)/i.test(reqPath)) return true;
  if (/^\/(health|livez|readyz)(\/|$)/i.test(reqPath)) return true;
  return req?.method === "POST" && /^\/device\/readings\/?$/i.test(reqPath);
}

/**
 * General API Limiter (applied to all /api routes).
 * Allows 300 requests per 15 minutes per IP; sheds non-critical dashboard/analytics bursts
 * before emergency routes, health probes, or device telemetry ingestion.
 */
const apiLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  skip: (req) => shouldSkipApiLimiter(req, config.isTest),
  message: {
    success: false,
    error: "Too many API requests. Please try again later.",
  },
});

/**
 * Sensitive Authentication Limiter.
 * Protects login, registration, and OTP verification against brute-force attacks.
 * Allows 20 requests per 15 minutes.
 */
const authLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  message: {
    success: false,
    error: "Too many authentication attempts. Please try again later.",
  },
});

/**
 * Telemetry Ingestion Limiter.
 * Protects device sensor data submission (/api/device/readings).
 * Allows 120 submissions per minute (2 Hz).
 */
const telemetryLimiter = createLimiter({
  windowMs: 60 * 1000,
  limit: 120,
  message: {
    success: false,
    error: "Too many telemetry submissions. Please slow down.",
  },
});

/**
 * Device Management Limiter.
 * Protects device registration, listing, renaming, and removal.
 * Allows 100 requests per 15 minutes.
 */
const deviceLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  keyGenerator: customerKeyGenerator,
  message: {
    success: false,
    error: "Too many device requests. Please try again later.",
  },
});

/**
 * Administrative Limiter.
 * Protects privileged admin endpoints.
 * Allows 50 requests per 15 minutes.
 */
const adminLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 50,
  keyGenerator: customerKeyGenerator,
  message: {
    success: false,
    error: "Too many administrative requests. Please try again later.",
  },
});

/**
 * Telemetry Query Limiter.
 * Protects historical and analytics queries (vitals, environment, location, falls).
 * Allows 120 requests per minute.
 */
const queryLimiter = createLimiter({
  windowMs: 60 * 1000,
  limit: 120,
  keyGenerator: customerKeyGenerator,
  message: {
    success: false,
    error: "Too many telemetry queries. Please try again later.",
  },
});

/**
 * Creates a Redis-backed store adapter for express-rate-limit so multiple
 * backend instances share rate-limit counters consistently.
 */
function createRedisRateLimitStore(
  redisClient,
  { prefix = "swaas:rl:", windowMs = 15 * 60 * 1000 } = {},
) {
  let effectiveWindowMs = windowMs;

  return {
    init(options) {
      if (options && Number.isFinite(options.windowMs) && options.windowMs > 0) {
        effectiveWindowMs = options.windowMs;
      }
    },

    async increment(key) {
      const namespacedKey = `${prefix}${key}`;
      const result = await redisClient.incrWithExpiry(namespacedKey, effectiveWindowMs);
      const totalHits = Number(result?.totalHits ?? result?.count ?? 1);
      const resetTime =
        result?.resetTime instanceof Date
          ? result.resetTime
          : new Date(Date.now() + effectiveWindowMs);

      return { totalHits, resetTime };
    },

    async decrement(key) {
      if (typeof redisClient.decr === "function") {
        await redisClient.decr(`${prefix}${key}`);
      }
    },

    async resetKey(key) {
      if (typeof redisClient.del === "function") {
        await redisClient.del(`${prefix}${key}`);
      }
    },
  };
}

/**
 * Public WebSocket Ticket Verification Limiter.
 * Prevents anonymous floods against MongoDB findOneAndDelete on /api/emergency/ws-ticket/verify.
 * Allows 30 requests per minute per IP.
 */
const wsTicketVerifyLimiter = createLimiter({
  windowMs: 60 * 1000,
  limit: 30,
  message: {
    success: false,
    error: "Too many ticket verification requests. Please slow down.",
  },
});

module.exports = {
  createLimiter,
  createRedisRateLimitStore,
  customerKeyGenerator,
  shouldSkipApiLimiter,
  apiLimiter,
  authLimiter,
  telemetryLimiter,
  deviceLimiter,
  adminLimiter,
  queryLimiter,
  wsTicketVerifyLimiter,
};
