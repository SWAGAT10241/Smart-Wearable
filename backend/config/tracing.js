let activeSdk = null;
let initialized = false;

function initTracing({
  endpoint = process.env.OTEL_EXPORTER_OTLP_ENDPOINT || "",
  serviceName = process.env.OTEL_SERVICE_NAME || "trailguard-backend",
  sdkFactory = null,
} = {}) {
  const trimmedEndpoint = String(endpoint || "").trim();
  if (!trimmedEndpoint) {
    return false;
  }

  let sdk = null;
  if (typeof sdkFactory === "function") {
    sdk = sdkFactory({ endpoint: trimmedEndpoint, serviceName });
  } else {
    try {
      const { NodeSDK } = require("@opentelemetry/sdk-node");
      const {
        getNodeAutoInstrumentations,
      } = require("@opentelemetry/auto-instrumentations-node");
      sdk = new NodeSDK({
        serviceName,
        instrumentations: [getNodeAutoInstrumentations()],
      });
    } catch {
      return false;
    }
  }

  if (!sdk || typeof sdk.start !== "function") {
    return false;
  }

  sdk.start();
  activeSdk = sdk;
  initialized = true;
  return true;
}

async function shutdownTracing() {
  if (!initialized || !activeSdk || typeof activeSdk.shutdown !== "function") {
    return false;
  }

  const sdk = activeSdk;
  activeSdk = null;
  initialized = false;
  await sdk.shutdown();
  return true;
}

function isTracingEnabled() {
  return initialized;
}

function resetTracingForTest() {
  activeSdk = null;
  initialized = false;
}

module.exports = {
  initTracing,
  shutdownTracing,
  isTracingEnabled,
  resetTracingForTest,
};
