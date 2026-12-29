/**
 * Read-only Query Plan Verification (`EXPLAIN` / `EXPLAIN ANALYZE`).
 *
 * Usage:
 *   node scripts/checkQueryPlans.js
 *
 * Runs against MongoDB when MONGODB_URI is reachable and PostgreSQL when POSTGRES_URI is set.
 * Designed to fail fast if indexed production queries degrade into full collection/table scans.
 */

const DEFAULT_MAX_EXAMINE_RATIO = 20;
const DEFAULT_MAX_EXAMINE_FLOOR = 100;
const DEFAULT_PG_SEQSCAN_ROW_LIMIT = 500;
const DEFAULT_PG_MAX_EXEC_MS = 100;

function collectMongoStages(planNode, out = []) {
  if (!planNode || typeof planNode !== "object") return out;
  if (typeof planNode.stage === "string") {
    out.push(planNode.stage);
  }
  if (planNode.inputStage) collectMongoStages(planNode.inputStage, out);
  if (Array.isArray(planNode.inputStages)) {
    for (const child of planNode.inputStages) collectMongoStages(child, out);
  }
  if (planNode.queryPlanner) collectMongoStages(planNode.queryPlanner, out);
  if (planNode.winningPlan) collectMongoStages(planNode.winningPlan, out);
  if (planNode.queryPlan) collectMongoStages(planNode.queryPlan, out);
  if (planNode.executionStats?.executionStages) {
    collectMongoStages(planNode.executionStats.executionStages, out);
  }
  if (Array.isArray(planNode.stages)) {
    for (const stage of planNode.stages) {
      if (stage.$cursor) collectMongoStages(stage.$cursor, out);
    }
  }
  return out;
}

function analyzeMongoExplain(name, explainOutput, options = {}) {
  const maxRatio = options.maxExamineRatio || DEFAULT_MAX_EXAMINE_RATIO;
  const examineFloor = options.examineFloor || DEFAULT_MAX_EXAMINE_FLOOR;

  const stages = collectMongoStages(explainOutput);
  const usesIndex = stages.some((s) =>
    ["IXSCAN", "IDHACK", "COUNT_SCAN", "EXPRESS_IXSCAN"].includes(s),
  );
  const hasCollScan = stages.includes("COLLSCAN");

  const stats = explainOutput?.executionStats || {};
  const nReturned = Number(stats.nReturned ?? 0);
  const totalDocsExamined = Number(stats.totalDocsExamined ?? 0);
  const excessiveScan =
    totalDocsExamined > Math.max(examineFloor, nReturned * maxRatio);

  const issues = [];
  if (hasCollScan && !usesIndex) {
    issues.push("Query plan used COLLSCAN instead of an index scan");
  }
  if (excessiveScan) {
    issues.push(
      `Examined ${totalDocsExamined} docs to return ${nReturned} (exceeds ratio guard)`,
    );
  }

  return {
    name,
    ok: issues.length === 0,
    stages,
    nReturned,
    totalDocsExamined,
    issues,
  };
}

function collectPgPlanNodes(node, out = []) {
  if (!node || typeof node !== "object") return out;
  out.push(node);
  if (Array.isArray(node.Plans)) {
    for (const child of node.Plans) collectPgPlanNodes(child, out);
  }
  return out;
}

function analyzePostgresExplain(name, explainRows, options = {}) {
  const seqScanRowLimit = options.seqScanRowLimit || DEFAULT_PG_SEQSCAN_ROW_LIMIT;
  const maxExecMs = options.maxExecMs || DEFAULT_PG_MAX_EXEC_MS;

  const root = Array.isArray(explainRows) ? explainRows[0]?.["QUERY PLAN"]?.[0] : null;
  if (!root || !root.Plan) {
    return { name, ok: false, issues: ["Missing Postgres JSON EXPLAIN plan"] };
  }

  const nodes = collectPgPlanNodes(root.Plan);
  const issues = [];

  for (const node of nodes) {
    const rows = Number(node["Actual Rows"] ?? node["Plan Rows"] ?? 0);
    if (node["Node Type"] === "Seq Scan" && rows > seqScanRowLimit) {
      issues.push(
        `Seq Scan on ${node["Relation Name"] || "table"} scanned ${rows} rows (> ${seqScanRowLimit})`,
      );
    }
  }

  const executionTimeMs = Number(root["Execution Time"] ?? 0);
  if (executionTimeMs > maxExecMs) {
    issues.push(`Execution time ${executionTimeMs}ms exceeded ${maxExecMs}ms budget`);
  }

  return {
    name,
    ok: issues.length === 0,
    executionTimeMs,
    nodeTypes: nodes.map((n) => n["Node Type"]),
    issues,
  };
}

async function auditMongoQueries(mongooseConnection) {
  const checks = [
    {
      name: "users.findOne(email)",
      run: () =>
        mongooseConnection
          .collection("users")
          .find({ email: "audit@example.com" })
          .explain("executionStats"),
    },
    {
      name: "devices.findOne(deviceId)",
      run: () =>
        mongooseConnection
          .collection("devices")
          .find({ deviceId: "TG-AUDIT-001" })
          .explain("executionStats"),
    },
    {
      name: "emergencysessions.active(status, expiresAt)",
      run: () =>
        mongooseConnection
          .collection("emergencysessions")
          .find({ status: "active", expiresAt: { $gt: new Date() } })
          .explain("executionStats"),
    },
    {
      name: "auditlogs.bySession(sessionId)",
      run: () =>
        mongooseConnection
          .collection("auditlogs")
          .find({ sessionId: "audit-session-check" })
          .explain("executionStats"),
    },
  ];

  const results = [];
  for (const check of checks) {
    const explain = await check.run();
    results.push(analyzeMongoExplain(check.name, explain));
  }
  return results;
}

async function auditPostgresQueries(pool) {
  const checks = [
    {
      name: "users.by_email",
      sql: "EXPLAIN (ANALYZE, FORMAT JSON) SELECT id, role FROM users WHERE email = $1",
      params: ["audit@example.com"],
    },
    {
      name: "devices.by_user_id",
      sql: "EXPLAIN (ANALYZE, FORMAT JSON) SELECT device_id, status FROM devices WHERE user_id = $1",
      params: ["00000000-0000-0000-0000-000000000000"],
    },
  ];

  const results = [];
  for (const check of checks) {
    const res = await pool.query(check.sql, check.params);
    results.push(analyzePostgresExplain(check.name, res.rows));
  }
  return results;
}

async function main() {
  require("dotenv").config();
  const mongoose = require("mongoose");
  const { postgresManager } = require("../config/postgres");

  let hadFailure = false;

  if (process.env.MONGODB_URI) {
    await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
    try {
      const mongoResults = await auditMongoQueries(mongoose.connection);
      for (const item of mongoResults) {
        console.info(`[mongo] ${item.name}: ${item.ok ? "PASS" : `FAIL (${item.issues.join("; ")})`}`);
        if (!item.ok) hadFailure = true;
      }
    } finally {
      await mongoose.disconnect();
    }
  } else {
    console.info("[mongo] Skipped (MONGODB_URI not set)");
  }

  if (postgresManager.isConfigured()) {
    try {
      const pgResults = await auditPostgresQueries(postgresManager.getPool());
      for (const item of pgResults) {
        console.info(`[postgres] ${item.name}: ${item.ok ? "PASS" : `FAIL (${item.issues.join("; ")})`}`);
        if (!item.ok) hadFailure = true;
      }
    } finally {
      await postgresManager.close();
    }
  } else {
    console.info("[postgres] Skipped (POSTGRES_URI not set)");
  }

  if (hadFailure) {
    process.exitCode = 1;
  }
}

if (require.main === module) {
  main().catch((err) => {
    console.error("Query plan audit failed:", err.message);
    process.exitCode = 1;
  });
}

module.exports = {
  collectMongoStages,
  analyzeMongoExplain,
  collectPgPlanNodes,
  analyzePostgresExplain,
  auditMongoQueries,
  auditPostgresQueries,
};
