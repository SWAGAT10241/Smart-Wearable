#!/usr/bin/env node
/**
 * Zero-dependency HTTP load test smoke script for TrailGuard backend.
 * Usage:
 *   BASE_URL=http://localhost:5001 PATH_TARGET=/livez CONCURRENCY=20 TOTAL_REQUESTS=200 node scripts/loadTest.js
 */

const { performance } = require("node:perf_hooks");

function percentile(sorted, p) {
  if (sorted.length === 0) return 0;
  const idx = Math.min(
    sorted.length - 1,
    Math.max(0, Math.ceil((p / 100) * sorted.length) - 1),
  );
  return Number(sorted[idx].toFixed(2));
}

async function runLoadTest({
  baseUrl = process.env.BASE_URL || "http://127.0.0.1:5001",
  targetPath = process.env.PATH_TARGET || "/livez",
  concurrency = Number(process.env.CONCURRENCY || 20),
  totalRequests = Number(process.env.TOTAL_REQUESTS || 200),
} = {}) {
  const url = `${baseUrl.replace(/\/$/, "")}${targetPath}`;
  const latencies = [];
  let completed = 0;
  let errors = 0;
  let nextIndex = 0;
  const startedAt = performance.now();

  async function worker() {
    while (true) {
      const idx = nextIndex++;
      if (idx >= totalRequests) break;
      const reqStart = performance.now();
      try {
        const res = await fetch(url, { method: "GET" });
        if (!res.ok) errors += 1;
        await res.arrayBuffer();
      } catch {
        errors += 1;
      } finally {
        latencies.push(performance.now() - reqStart);
        completed += 1;
      }
    }
  }

  const workers = Array.from(
    { length: Math.min(concurrency, totalRequests) },
    () => worker(),
  );
  await Promise.all(workers);

  const durationSec = Math.max(0.001, (performance.now() - startedAt) / 1000);
  latencies.sort((a, b) => a - b);

  const summary = {
    url,
    totalRequests: completed,
    concurrency: Math.min(concurrency, totalRequests),
    errors,
    errorRatePct: Number(((errors / Math.max(1, completed)) * 100).toFixed(2)),
    durationSec: Number(durationSec.toFixed(2)),
    rps: Number((completed / durationSec).toFixed(1)),
    p50Ms: percentile(latencies, 50),
    p95Ms: percentile(latencies, 95),
    p99Ms: percentile(latencies, 99),
  };

  return summary;
}

if (require.main === module) {
  runLoadTest()
    .then((summary) => {
      console.log(JSON.stringify(summary, null, 2));
      if (summary.errors > 0) process.exitCode = 1;
    })
    .catch((err) => {
      console.error(err.message);
      process.exit(1);
    });
}

module.exports = { runLoadTest, percentile };
