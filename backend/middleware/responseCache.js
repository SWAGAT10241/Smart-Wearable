const crypto = require("crypto");

const DEFAULT_TTL_MS = 30000;
const DEFAULT_MAX_ENTRIES = 200;
const DEFAULT_JITTER_RATIO = 0.1;
const DEFAULT_COALESCE_TIMEOUT_MS = 10000;

function computePayloadEtag(payload) {
  const serialized = typeof payload === "string" ? payload : JSON.stringify(payload ?? null);
  const hash = crypto.createHash("sha256").update(serialized, "utf8").digest("base64url").slice(0, 22);
  return `"${hash}"`;
}

function matchesIfNoneMatch(headerValue, currentEtag) {
  if (!headerValue || !currentEtag) return false;
  const raw = String(headerValue).trim();
  if (raw === "*") return true;
  const normalizedTarget = currentEtag.replace(/^W\//, "");
  return raw.split(",").some((candidate) => candidate.trim().replace(/^W\//, "") === normalizedTarget);
}

function sendCachedJsonOr304(req, res, payload, etag) {
  if (etag) {
    res.setHeader?.("ETag", etag);
  }
  const clientEtag = req.headers?.["if-none-match"] || req.get?.("if-none-match");
  if (etag && matchesIfNoneMatch(clientEtag, etag)) {
    res.status(304);
    if (typeof res.end === "function") {
      return res.end();
    }
    return res.json(undefined);
  }
  return res.status(200).json(payload);
}

function computeJitteredTtlMs(ttlMs, jitterRatio, randomFn) {
  const safeTtl = Math.max(1000, Number(ttlMs) || DEFAULT_TTL_MS);
  const safeJitter = Math.min(0.5, Math.max(0, Number(jitterRatio) || 0));
  if (safeJitter === 0) return safeTtl;
  // Negative-only jitter spreads expirations without exceeding the caller's max TTL.
  const factor = 1 - Math.max(0, Math.min(1, Number(randomFn()) || 0)) * safeJitter;
  return Math.max(1000, Math.round(safeTtl * factor));
}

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
  jitterRatio = DEFAULT_JITTER_RATIO,
  coalesce = true,
  coalesceTimeoutMs = DEFAULT_COALESCE_TIMEOUT_MS,
  randomFn = Math.random,
  keyFn = (req) => `${req.method}:${req.originalUrl || req.url}`,
} = {}) {
  const inFlight = new Map();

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
        const etag = computePayloadEtag(cached);
        return sendCachedJsonOr304(req, res, cached, etag);
      }
    } catch {
      // Fail open on cache read errors so API requests keep working.
    }

    // Single-flight coalescing: wait for an existing leader request on the same key.
    if (coalesce && inFlight.has(cacheKey)) {
      const sharedBody = await inFlight.get(cacheKey).promise;
      if (sharedBody !== undefined) {
        res.setHeader?.("X-Cache", "COALESCED");
        const etag = computePayloadEtag(sharedBody);
        return sendCachedJsonOr304(req, res, sharedBody, etag);
      }
    }

    let resolveFlight;
    let settled = false;
    let timer = null;
    const settleFlight = (value) => {
      if (settled) return;
      settled = true;
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
      if (inFlight.get(cacheKey)?.resolve === resolveFlight) {
        inFlight.delete(cacheKey);
      }
      resolveFlight?.(value);
    };

    if (coalesce) {
      const promise = new Promise((resolve) => {
        resolveFlight = resolve;
      });
      if (coalesceTimeoutMs > 0) {
        timer = setTimeout(() => settleFlight(undefined), coalesceTimeoutMs);
        timer.unref?.();
      }
      inFlight.set(cacheKey, { promise, resolve: resolveFlight });
      res.once?.("close", () => settleFlight(undefined));
      res.once?.("finish", () => settleFlight(undefined));
    }

    res.setHeader?.("X-Cache", "MISS");
    const originalJson = res.json.bind(res);
    res.json = (body) => {
      if (res.statusCode === 200) {
        const etag = computePayloadEtag(body);
        res.setHeader?.("ETag", etag);
        const effectiveTtlMs = computeJitteredTtlMs(ttlMs, jitterRatio, randomFn);
        Promise.resolve(store.set(cacheKey, body, effectiveTtlMs)).catch(() => {});
        settleFlight(body);
        const clientEtag = req.headers?.["if-none-match"] || req.get?.("if-none-match");
        if (matchesIfNoneMatch(clientEtag, etag)) {
          res.status(304);
          return typeof res.end === "function" ? res.end() : res;
        }
      } else {
        settleFlight(undefined);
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
  computePayloadEtag,
  matchesIfNoneMatch,
  createMemoryCacheStore,
  createRedisCacheStore,
  createResponseCache,
};
