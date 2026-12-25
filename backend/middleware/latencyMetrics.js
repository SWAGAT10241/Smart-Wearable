const MAX_SAMPLES = 500;
const IGNORED_PATHS = new Set(["/api/health", "/livez", "/readyz", "/"]);

const samples = [];
let totalRequests = 0;
let serverErrors = 0;

function percentile(sorted, p) {
  if (sorted.length === 0) return 0;
  const idx = Math.min(
    sorted.length - 1,
    Math.max(0, Math.ceil((p / 100) * sorted.length) - 1),
  );
  return Math.round(sorted[idx] * 100) / 100;
}

function recordLatency(durationMs, statusCode) {
  if (!Number.isFinite(durationMs) || durationMs < 0) return;

  totalRequests += 1;
  if (statusCode >= 500) {
    serverErrors += 1;
  }

  samples.push(durationMs);
  if (samples.length > MAX_SAMPLES) {
    samples.shift();
  }
}

function getLatencySnapshot() {
  const sorted = [...samples].sort((a, b) => a - b);
  return {
    sampleCount: samples.length,
    totalRequests,
    serverErrors,
    p50Ms: percentile(sorted, 50),
    p95Ms: percentile(sorted, 95),
    p99Ms: percentile(sorted, 99),
  };
}

function resetLatencyMetrics() {
  samples.length = 0;
  totalRequests = 0;
  serverErrors = 0;
}

function latencyMetricsMiddleware(req, res, next) {
  const requestPath = req.path || "";
  if (IGNORED_PATHS.has(requestPath)) {
    return next();
  }

  const startNs = process.hrtime.bigint();
  res.once("finish", () => {
    const durationMs = Number(process.hrtime.bigint() - startNs) / 1e6;
    recordLatency(durationMs, res.statusCode || 200);
  });

  return next();
}

module.exports = {
  latencyMetricsMiddleware,
  getLatencySnapshot,
  recordLatency,
  resetLatencyMetrics,
  MAX_SAMPLES,
};
