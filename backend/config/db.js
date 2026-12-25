const mongoose = require("mongoose");

const DEFAULT_MAX_RETRIES = 5;
const DEFAULT_INITIAL_DELAY_MS = 1500;
const DEFAULT_MAX_POOL_SIZE = 25;
const DEFAULT_MIN_POOL_SIZE = 5;
const DEFAULT_MAX_IDLE_TIME_MS = 30000;
const DEFAULT_SERVER_SELECTION_TIMEOUT_MS = 5000;
const DEFAULT_SOCKET_TIMEOUT_MS = 45000;

let listenersAttached = false;

function parsePositiveInt(value, fallback) {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function getMongoPoolOptions(env = process.env) {
  const maxPoolSize = parsePositiveInt(env.MONGODB_MAX_POOL_SIZE, DEFAULT_MAX_POOL_SIZE);
  const rawMinPoolSize = parsePositiveInt(env.MONGODB_MIN_POOL_SIZE, DEFAULT_MIN_POOL_SIZE);
  const minPoolSize = Math.min(rawMinPoolSize, maxPoolSize);

  return {
    maxPoolSize,
    minPoolSize,
    maxIdleTimeMS: parsePositiveInt(env.MONGODB_MAX_IDLE_TIME_MS, DEFAULT_MAX_IDLE_TIME_MS),
    serverSelectionTimeoutMS: parsePositiveInt(
      env.MONGODB_SERVER_SELECTION_TIMEOUT_MS,
      DEFAULT_SERVER_SELECTION_TIMEOUT_MS,
    ),
    socketTimeoutMS: parsePositiveInt(env.MONGODB_SOCKET_TIMEOUT_MS, DEFAULT_SOCKET_TIMEOUT_MS),
  };
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function attachConnectionListeners(connection) {
  if (!connection || listenersAttached || typeof connection.on !== "function") {
    return;
  }
  listenersAttached = true;

  connection.on("disconnected", () => {
    if (process.env.NODE_ENV !== "test") {
      console.warn("mongodb_disconnected", { state: connection.readyState });
    }
  });

  connection.on("reconnected", () => {
    if (process.env.NODE_ENV !== "test") {
      console.info("mongodb_reconnected", { host: connection.host || "unknown" });
    }
  });

  connection.on("error", (err) => {
    if (process.env.NODE_ENV !== "test") {
      console.error("mongodb_connection_error", {
        errorType: err?.name || "MongoError",
      });
    }
  });
}

/**
 * Connects to MongoDB with bounded exponential backoff retries so transient
 * startup blips recover automatically without crash-looping immediately.
 */
async function connectDB({
  uri = process.env.MONGODB_URI,
  maxRetries = DEFAULT_MAX_RETRIES,
  initialDelayMs = DEFAULT_INITIAL_DELAY_MS,
  options = {},
  mongooseInstance = mongoose,
  sleepFn = sleep,
} = {}) {
  attachConnectionListeners(mongooseInstance.connection);

  const connectOptions = {
    ...getMongoPoolOptions(),
    ...options,
  };

  let attempt = 0;
  while (true) {
    try {
      await mongooseInstance.connect(uri, connectOptions);
      console.info("mongodb_connected", {
        host: mongooseInstance.connection?.host || "connected",
        maxPoolSize: connectOptions.maxPoolSize,
        minPoolSize: connectOptions.minPoolSize,
      });
      return mongooseInstance.connection;
    } catch (err) {
      attempt += 1;
      const errorType = err?.name || "MongoError";
      if (attempt > maxRetries) {
        console.error("mongodb_connection_exhausted", {
          attempts: attempt,
          errorType,
        });
        throw err;
      }

      const delayMs = initialDelayMs * Math.pow(2, attempt - 1);
      console.warn("mongodb_retry_scheduled", {
        attempt,
        maxRetries,
        delayMs,
        errorType,
      });
      await sleepFn(delayMs);
    }
  }
}

connectDB.getMongoPoolOptions = getMongoPoolOptions;

module.exports = connectDB;