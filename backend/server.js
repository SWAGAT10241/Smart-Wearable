const logger = require("./utils/logger");
if (process.env.NODE_ENV === "production") {
  logger.installRedactedConsole();
}

const http = require("http");
const mongoose = require("mongoose");
const config = require("./config/env");
const connectDB = require("./config/db");
const { postgresManager } = require("./config/postgres");
const { initSentry } = require("./config/sentry");
const { initTracing, shutdownTracing } = require("./config/tracing");
const { app } = require("./app");
const {
  initWebSocket,
  initClusterPubSub,
  closeClusterPubSub,
} = require("./realtime/socketManager");

const server = http.createServer(app);
server.keepAliveTimeout = 65000;
server.headersTimeout = 66000;
server.requestTimeout = 30000;
initSentry();
initTracing();

// Attach WebSocket live broadcast server and cross-instance Redis Pub/Sub bridge
initWebSocket(server);
initClusterPubSub(config.redis);

// Handle server-level errors such as port collisions
server.on("error", (err) => {
  if (err.code === "EADDRINUSE") {
    console.error(
      `\n[TrailGuard] Port ${config.port} is already in use by another process.`
    );
    console.error(
      `Run "lsof -i :${config.port}" and terminate the lingering process to free the port.\n`
    );
  } else {
    console.error("[TrailGuard] Server startup error:", err);
  }
  process.exit(1);
});

// Connect database and launch server
connectDB()
  .then(() => {
    server.listen(config.port, () => {
      console.info("server_started", {
        port: config.port,
        env: config.env,
        postgresConfigured: postgresManager.isConfigured(),
        redisConfigured: Boolean(config.redis?.host),
        searchSinkConfigured: Boolean(config.searchSink?.url),
      });
      console.info("websocket_ready", { path: "/live" });
    });
  })
  .catch((error) => {
    console.error("server_startup_aborted", {
      reason: "mongodb_unavailable",
      errorType: error?.name || "Error",
    });
    process.exit(1);
  });

// Graceful shutdown to release port 3000 and database connections immediately
const gracefulShutdown = (signal) => {
  console.info("server_shutdown_started", { signal });
  closeClusterPubSub();
  server.close(async () => {
    console.info("server_listeners_closed");
    try {
      await shutdownTracing();
    } catch (err) {
      console.error("tracing_shutdown_error", { errorType: err?.name || "Error" });
    }
    try {
      if (mongoose.connection.readyState !== 0) {
        await mongoose.connection.close(false);
        console.info("mongodb_closed");
      }
    } catch (err) {
      console.error("mongodb_shutdown_error", { errorType: err?.name || "Error" });
    }
    try {
      if (postgresManager.isConfigured()) {
        await postgresManager.close();
        console.info("postgres_closed");
      }
    } catch (err) {
      console.error("postgres_shutdown_error", { errorType: err?.name || "Error" });
    }
    process.exit(0);
  });

  setTimeout(() => {
    console.error("server_force_exit");
    process.exit(1);
  }, 3000).unref();
};

process.on("SIGINT", () => gracefulShutdown("SIGINT"));
process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
process.once("SIGUSR2", () => gracefulShutdown("SIGUSR2"));

process.on("unhandledRejection", (reason) => {
  console.error("unhandled_promise_rejection", {
    errorType: reason?.name || typeof reason,
  });
});

process.on("uncaughtException", (error) => {
  console.error("uncaught_exception", {
    errorType: error?.name || "Error",
  });
  gracefulShutdown("uncaughtException");
});
