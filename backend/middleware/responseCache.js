const DEFAULT_TTL_MS = 30000;
const DEFAULT_MAX_ENTRIES = 200;

/**
 * Bounded in-memory TTL cache store (default fallback when Redis is unconfigured).
 */
function createMemoryCacheStore({
  maxEntries = DEFAULT_MAX_ENTRIES,
  nowFn = () => Date.now(),
} = {}) {
  const entries = new Map();

  return {
    async get(key) {
      const record = entries.get(key);
      if (!record) return null;
      if (record.expiresAt <= nowFn()) {
        entries.delete(key);
        return null;
      }
      return record.value;
    },

    async set(key, value, ttlMs = DEFAULT_TTL_MS) {
      if (entries.size >= maxEntries && !entries.has(key)) {
        const oldestKey = entries.keys().next().value;
        if (oldestKey !== undefined) {
          entries.delete(oldestKey);
        }
      }
      entries.set(key, {
        value,
        expiresAt: nowFn() + Math.max(1000, ttlMs),
      });
    },

    clear() {
      entries.clear();
    },

    size() {
      return entries.size;
    },
  };
}

/**
 * Express GET JSON response caching middleware.
 * Accepts any Redis-compatible async store `{ get(key), set(key, value, ttlMs) }`.
 * Privacy safety: callers MUST provide a custom `keyFn` when caching user-scoped routes.
 */
function createResponseCache({
  store = createMemoryCacheStore(),
  ttlMs = DEFAULT_TTL_MS,
  keyFn = (req) => `${req.method}:${req.originalUrl || req.url}`,
} = {}) {
  return async function responseCacheMiddleware(req, res, next) {
    if (req.method !== "GET") {
      return next();
    }

    const cacheKey = keyFn(req);
    if (!cacheKey) {
      return next();
    }

    try {
      const cached = await store.get(cacheKey);
      if (cached !== null && cached !== undefined) {
        res.setHeader?.("X-Cache", "HIT");
        return res.status(200).json(cached);
      }
    } catch {
      // Fail open on cache read errors so API requests keep working.
    }

    res.setHeader?.("X-Cache", "MISS");
    const originalJson = res.json.bind(res);
    res.json = (body) => {
      if (res.statusCode === 200) {
        Promise.resolve(store.set(cacheKey, body, ttlMs)).catch(() => {});
      }
      return originalJson(body);
    };

    return next();
  };
}

/**
 * Creates a Redis-backed cache store adapter compatible with createResponseCache.
 * Expects a client providing async `get(key)` and `set(key, value, ttlMs)` methods.
 */
function createRedisCacheStore(redisClient, { prefix = "swaas:cache:" } = {}) {
  return {
    async get(key) {
      if (!redisClient || typeof redisClient.get !== "function") {
        return null;
      }
      const raw = await redisClient.get(`${prefix}${key}`);
      if (raw === null || raw === undefined) {
        return null;
      }
      if (typeof raw === "string") {
        try {
          return JSON.parse(raw);
        } catch {
          return raw;
        }
      }
      return raw;
    },

    async set(key, value, ttlMs = DEFAULT_TTL_MS) {
      if (!redisClient || typeof redisClient.set !== "function") {
        return;
      }
      const serialized = typeof value === "string" ? value : JSON.stringify(value);
      await redisClient.set(`${prefix}${key}`, serialized, Math.max(1000, ttlMs));
    },
  };
}

module.exports = {
  createMemoryCacheStore,
  createRedisCacheStore,
  createResponseCache,
};
