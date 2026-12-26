require("dotenv").config();

const isProduction = process.env.NODE_ENV === "production";
const isTest = process.env.NODE_ENV === "test";

if (
  isProduction &&
  (!process.env.JWT_SECRET ||
    process.env.JWT_SECRET.trim().length < 16 ||
    process.env.JWT_SECRET.includes("default-dev-secret"))
) {
  throw new Error("A strong JWT_SECRET (min 16 chars) must be configured in production");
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

module.exports = config;
