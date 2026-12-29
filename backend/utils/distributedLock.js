const crypto = require("crypto");

const DEFAULT_LOCK_TTL_MS = 15000;
const RELEASE_LUA_SCRIPT =
  'if redis.call("get", KEYS[1]) == ARGV[1] then return redis.call("del", KEYS[1]) else return 0 end';

/**
 * In-memory atomic lock store (default fallback when Redis is unconfigured).
 */
function createMemoryLockStore({ nowFn = () => Date.now() } = {}) {
  const locks = new Map();

  return {
    async acquire(key, token, ttlMs = DEFAULT_LOCK_TTL_MS) {
      const now = nowFn();
      const existing = locks.get(key);
      if (existing && existing.expiresAt > now) {
        return false;
      }
      locks.set(key, {
        token,
        expiresAt: now + Math.max(100, Number(ttlMs) || DEFAULT_LOCK_TTL_MS),
      });
      return true;
    },

    async release(key, token) {
      const existing = locks.get(key);
      if (!existing || existing.token !== token) {
        return false;
      }
      locks.delete(key);
      return true;
    },

    size() {
      return locks.size;
    },
  };
}

/**
 * Redis distributed lock store adapter using atomic `SET key token NX PX ttlMs`
 * and owner-checked Lua compare-and-delete unlock.
 */
function createRedisLockStore(redisClient, { prefix = "swaas:lock:" } = {}) {
  return {
    async acquire(key, token, ttlMs = DEFAULT_LOCK_TTL_MS) {
      if (!redisClient || typeof redisClient.set !== "function") {
        throw new Error("Redis client with set() is required");
      }
      const safeTtl = Math.max(100, Number(ttlMs) || DEFAULT_LOCK_TTL_MS);
      const result = await redisClient.set(`${prefix}${key}`, token, { NX: true, PX: safeTtl });
      return result === "OK" || result === true;
    },

    async release(key, token) {
      if (!redisClient) return false;
      if (typeof redisClient.eval === "function") {
        const deleted = await redisClient.eval(RELEASE_LUA_SCRIPT, {
          keys: [`${prefix}${key}`],
          arguments: [token],
        });
        return Number(deleted) === 1;
      }
      if (typeof redisClient.get === "function" && typeof redisClient.del === "function") {
        const current = await redisClient.get(`${prefix}${key}`);
        if (current !== token) return false;
        const deleted = await redisClient.del(`${prefix}${key}`);
        return Number(deleted) >= 1;
      }
      return false;
    },
  };
}

/**
 * Coordinates mutually exclusive distributed jobs across workers via token-owned locks.
 */
function createDistributedLockManager({
  store = createMemoryLockStore(),
  defaultTtlMs = DEFAULT_LOCK_TTL_MS,
  tokenFactory = () => crypto.randomUUID(),
} = {}) {
  async function acquire(resourceKey, { ttlMs = defaultTtlMs } = {}) {
    if (!resourceKey || typeof resourceKey !== "string") {
      throw new Error("Lock resourceKey is required");
    }
    const token = tokenFactory();
    const acquired = await store.acquire(resourceKey, token, ttlMs);
    if (!acquired) {
      return null;
    }
    return {
      key: resourceKey,
      token,
      release: () => store.release(resourceKey, token),
    };
  }

  async function withLock(resourceKey, fn, options = {}) {
    if (typeof fn !== "function") {
      throw new Error("Lock callback function is required");
    }
    const handle = await acquire(resourceKey, options);
    if (!handle) {
      const err = new Error(`Could not acquire distributed lock for '${resourceKey}'`);
      err.code = "LOCK_CONTENTION";
      throw err;
    }
    try {
      return await fn(handle);
    } finally {
      await handle.release().catch(() => false);
    }
  }

  return {
    acquire,
    withLock,
  };
}

module.exports = {
  RELEASE_LUA_SCRIPT,
  createMemoryLockStore,
  createRedisLockStore,
  createDistributedLockManager,
};
