require("dotenv").config();
const { MongoClient } = require("mongodb");

const isProduction = process.env.NODE_ENV === "production";
const isTest = process.env.NODE_ENV === "test";

/**
 * Fail-fast validation for mandatory secrets and connection strings when booting in production.
 */
function validateProductionEnv(env = process.env) {
  const jwtSecret = String(env.JWT_SECRET || "").trim();
  const normalizedJwt = jwtSecret.toLowerCase();
  if (
    !jwtSecret ||
    jwtSecret.length < 16 ||
    normalizedJwt.includes("default-dev-secret") ||
    normalizedJwt.startsWith("replace-with")
  ) {
    throw new Error("A strong JWT_SECRET (min 16 chars) must be configured in production");
  }

  const mongoUri = String(env.MONGODB_URI || "").trim();
  if (!/^mongodb(\+srv)?:\/\/.+/i.test(mongoUri)) {
    throw new Error(
      "A valid MONGODB_URI (mongodb:// or mongodb+srv://) must be configured in production",
    );
  }
  try {
    // Parse and validate host list/options synchronously without opening any network connection.
    new MongoClient(mongoUri);
  } catch (err) {
    throw new Error(`Invalid MONGODB_URI in production: ${err.message}`);
  }

  const rawOrigins = String(env.CLIENT_URLS || env.CLIENT_URL || "").trim();
  const parsedOrigins = rawOrigins
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
  const isStrictHttpOrigin = (entry) => {
    try {
      const parsed = new URL(entry);
      return (
        (parsed.protocol === "http:" || parsed.protocol === "https:") &&
        !parsed.username &&
        !parsed.password &&
        parsed.pathname === "/" &&
        !parsed.search &&
        !parsed.hash &&
        entry === parsed.origin
      );
    } catch {
      return false;
    }
  };
  if (parsedOrigins.length === 0 || parsedOrigins.some((origin) => !isStrictHttpOrigin(origin))) {
    throw new Error(
      "Valid CLIENT_URLS or CLIENT_URL exact HTTP(S) origin(s) must be configured in production",
    );
  }
}

if (isProduction) {
  validateProductionEnv(process.env);
}

const clientUrls = (process.env.CLIENT_URLS || process.env.CLIENT_URL || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const config = {
  env: process.env.NODE_ENV || "development",
  isProduction,
  isTest,
  port: parseInt(process.env.PORT || "3000", 10),
  clientUrls,
  mongoUri: process.env.MONGODB_URI || "mongodb://localhost:27017/trailguard",
  jwtSecret: process.env.JWT_SECRET || (isTest ? "test-secret" : "default-dev-secret-change-in-production"),
  sessionSecret: process.env.SESSION_SECRET || (isTest ? "test-session" : "default-session-secret"),
  emergencyDossierPrivateKey: (process.env.EMERGENCY_DOSSIER_RSA_PRIVATE_KEY || "")
    .replace(/\\n/g, "\n")
    .trim(),
  google: {
    clientId: process.env.GOOGLE_CLIENT_ID || "",
    clientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
    callbackUrl: process.env.GOOGLE_CALLBACK_URL || "http://localhost:3000/api/auth/google/callback",
  },
  redis: {
    host: process.env.REDIS_HOST || "",
    port: parseInt(process.env.REDIS_PORT || "6379", 10),
    username: process.env.REDIS_USERNAME || "",
    password: process.env.REDIS_PASSWORD || "",
    tls: process.env.REDIS_TLS === "true",
  },
  postgres: {
    uri: process.env.POSTGRES_URI || "",
    maxPoolSize: parseInt(process.env.POSTGRES_MAX_POOL_SIZE || "15", 10),
    ssl: process.env.POSTGRES_SSL === "true",
  },
  searchSink: {
    url: process.env.SEARCH_SINK_URL || "",
    index: process.env.SEARCH_SINK_INDEX || "swaas-events",
    apiKey: process.env.SEARCH_SINK_API_KEY || "",
    format: process.env.SEARCH_SINK_FORMAT || "ndjson",
  },
  twilio: {
    accountSid: process.env.TWILIO_SID || "",
    authToken: process.env.TWILIO_AUTH_TOKEN || "",
    phoneNumber: process.env.TWILIO_PHONE_NUMBER || "",
    whatsappFrom: process.env.TWILIO_WHATSAPP_FROM || "",
  },
};

Object.defineProperty(config, "validateProductionEnv", {
  value: validateProductionEnv,
  enumerable: false,
});

module.exports = config;
