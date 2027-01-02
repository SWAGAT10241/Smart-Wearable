const express = require("express");
const cors = require("cors");
const passport = require("passport");
const helmet = require("helmet");
const mongoose = require("mongoose");

const config = require("./config/env");
const { getFeatureFlags } = require("./config/features");
require("./config/passport");

const {
  clients,
  broadcast,
  getClusterPubSubStatus,
} = require("./realtime/socketManager");
const { createApiRouter } = require("./routes");
const notFoundHandler = require("./middleware/notFoundHandler");
const errorHandler = require("./middleware/errorHandler");
const requestContextMiddleware = require("./middleware/requestContextMiddleware");
const {
  latencyMetricsMiddleware,
  getLatencySnapshot,
} = require("./middleware/latencyMetrics");
const { apiLimiter, authLimiter } = require("./middleware/rateLimiter");

const app = express();


// Disable x-powered-by header
app.disable("x-powered-by");

if (config.isProduction) {
  app.set("trust proxy", 1);
  if (config.clientUrls.length === 0) {
    throw new Error("CLIENT_URLS must be configured in production");
  }
}

// Security headers
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));

// CORS setup
app.use(
  cors({
    origin(origin, callback) {
      // Allow non-browser or server-to-server requests
      if (!origin) return callback(null, true);

      if (config.clientUrls.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error("CORS origin not allowed"));
    },
    credentials: true,
    methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Request-ID"],
    exposedHeaders: ["X-Request-ID"],
  }),
);

app.use(requestContextMiddleware);
app.use(latencyMetricsMiddleware);

// JSON body parser with strict size limit and raw body capture for device signatures
app.use(
  express.json({
    limit: "100kb",
    verify: (req, res, buffer) => {
      const requestPath = req.path.toLowerCase();
      if (/^\/api\/device\/readings(?:\/batch)?\/?$/.test(requestPath)) {
        req.rawBody = Buffer.from(buffer);
      }
    },
  }),
);

app.use(passport.initialize());

// Authentication rate limiting to prevent brute-force attacks (v1 and legacy unversioned aliases)
app.use(["/api/v1/auth/login", "/api/auth/login"], authLimiter);
app.use(["/api/v1/auth/register", "/api/auth/register"], authLimiter);

// Health & status endpoints
app.get("/", (req, res) => {
  res.status(200).json({
    status: "TrailGuard backend running",
  });
});

app.get(["/api/v1/health", "/api/health"], (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.status(200).json({
    status: "ok",
    version: "v1",
    message: "TrailGuard backend running",
    uptime: process.uptime(),
    latency: getLatencySnapshot(),
    features: getFeatureFlags(),
  });
});

app.get("/livez", (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.status(200).json({ status: "live" });
});

app.get("/readyz", (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  const isMongoReady = mongoose.connection.readyState === 1;
  res.status(isMongoReady ? 200 : 503).json({
    status: isMongoReady ? "ready" : "not_ready",
    dependencies: {
      mongodb: isMongoReady ? "available" : "unavailable",
      redisPubSub: getClusterPubSubStatus(),
    },
  });
});

// Scalable versioned (/api/v1) and backwards-compatible (/api) API routers protected by apiLimiter
app.use(["/api/v1", "/api"], apiLimiter, createApiRouter(broadcast));


// 404 Route Handler
app.use(notFoundHandler);

// Centralized Error Handler
app.use(errorHandler);

module.exports = {
  app,
  clients,
  broadcast,
};