const config = require("./env");

const DEFAULT_MAX_POOL_SIZE = 15;
const DEFAULT_IDLE_TIMEOUT_MS = 30000;
const DEFAULT_CONNECTION_TIMEOUT_MS = 5000;
const DEFAULT_STATEMENT_TIMEOUT_MS = 10000;
const DEFAULT_QUERY_TIMEOUT_MS = 12000;

function parsePositiveInt(value, fallback) {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function getPostgresPoolOptions(env = process.env) {
  const hasExplicitUri = Object.prototype.hasOwnProperty.call(
    env,
    "POSTGRES_URI",
  );
  const connectionString = hasExplicitUri
    ? env.POSTGRES_URI || ""
    : config.postgres?.uri || "";
  if (!connectionString) {
    return null;
  }

  return {
    connectionString,
    max: parsePositiveInt(env.POSTGRES_MAX_POOL_SIZE, DEFAULT_MAX_POOL_SIZE),
    idleTimeoutMillis: parsePositiveInt(
      env.POSTGRES_IDLE_TIMEOUT_MS,
      DEFAULT_IDLE_TIMEOUT_MS,
    ),
    connectionTimeoutMillis: parsePositiveInt(
      env.POSTGRES_CONNECTION_TIMEOUT_MS,
      DEFAULT_CONNECTION_TIMEOUT_MS,
    ),
    statement_timeout: parsePositiveInt(
      env.POSTGRES_STATEMENT_TIMEOUT_MS,
      DEFAULT_STATEMENT_TIMEOUT_MS,
    ),
    query_timeout: parsePositiveInt(
      env.POSTGRES_QUERY_TIMEOUT_MS,
      DEFAULT_QUERY_TIMEOUT_MS,
    ),
    ssl:
      env.POSTGRES_SSL === "true" || env.NODE_ENV === "production"
        ? { rejectUnauthorized: env.POSTGRES_SSL_REJECT_UNAUTHORIZED !== "false" }
        : undefined,
  };
}

function defaultPoolFactory(poolOptions) {
  // Lazy require so deployments running MongoDB-only do not crash before `pg` is installed.
  // eslint-disable-next-line global-require
  const { Pool } = require("pg");
  return new Pool(poolOptions);
}

/**
 * Creates a lazy PostgreSQL pool manager for SWAAS's ACID core layer.
 * Keeps startup non-fatal when POSTGRES_URI is unset.
 */
function createPostgresManager({
  env = process.env,
  poolFactory = defaultPoolFactory,
} = {}) {
  let pool = null;

  function isConfigured() {
    return Boolean(getPostgresPoolOptions(env));
  }

  function getPool() {
    if (pool) {
      return pool;
    }
    const poolOptions = getPostgresPoolOptions(env);
    if (!poolOptions) {
      return null;
    }
    pool = poolFactory(poolOptions);
    if (typeof pool.on === "function") {
      pool.on("error", (err) => {
        if (process.env.NODE_ENV !== "test") {
          console.error("postgres_pool_error", { errorType: err?.name || "PostgresError" });
        }
      });
    }
    return pool;
  }

  async function query(text, params = []) {
    const activePool = getPool();
    if (!activePool) {
      throw new Error("PostgreSQL is not configured (POSTGRES_URI missing)");
    }
    return activePool.query(text, params);
  }

  async function healthCheck() {
    if (!isConfigured()) {
      return { status: "unconfigured" };
    }
    try {
      await query("SELECT 1 AS ok");
      return { status: "available" };
    } catch (err) {
      return {
        status: "unavailable",
        errorType: err?.name || "PostgresError",
      };
    }
  }

  async function close() {
    if (!pool) {
      return;
    }
    const activePool = pool;
    pool = null;
    if (typeof activePool.end === "function") {
      await activePool.end();
    }
  }

  return {
    isConfigured,
    getPool,
    query,
    healthCheck,
    close,
  };
}

const postgresManager = createPostgresManager();

module.exports = {
  getPostgresPoolOptions,
  createPostgresManager,
  postgresManager,
};
