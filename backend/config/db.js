const mongoose = require("mongoose");

const DEFAULT_MAX_RETRIES = 5;
const DEFAULT_INITIAL_DELAY_MS = 1500;

let listenersAttached = false;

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
  mongooseInstance = mongoose,
  sleepFn = sleep,
} = {}) {
  attachConnectionListeners(mongooseInstance.connection);

  let attempt = 0;
  while (true) {
    try {
      await mongooseInstance.connect(uri);
      console.info("mongodb_connected", {
        host: mongooseInstance.connection?.host || "connected",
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

module.exports = connectDB;