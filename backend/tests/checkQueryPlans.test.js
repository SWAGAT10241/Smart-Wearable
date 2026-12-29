process.env.NODE_ENV = "test";

const {
  analyzeMongoExplain,
  analyzePostgresExplain,
} = require("../scripts/checkQueryPlans");

describe("Query Plan Audit (EXPLAIN / EXPLAIN ANALYZE analyzers)", () => {
  test("accepts indexed MongoDB IXSCAN plan and flags unindexed COLLSCAN", () => {
    const indexedPlan = analyzeMongoExplain("users.email", {
      queryPlanner: {
        winningPlan: {
          stage: "FETCH",
          inputStage: { stage: "IXSCAN", indexName: "email_1" },
        },
      },
      executionStats: { nReturned: 1, totalDocsExamined: 1 },
    });
    expect(indexedPlan.ok).toBe(true);
    expect(indexedPlan.stages).toEqual(["FETCH", "IXSCAN"]);

    const collScanPlan = analyzeMongoExplain("users.email", {
      queryPlanner: {
        winningPlan: { stage: "COLLSCAN" },
      },
      executionStats: { nReturned: 1, totalDocsExamined: 500 },
    });
    expect(collScanPlan.ok).toBe(false);
    expect(collScanPlan.issues.join(" ")).toMatch(/COLLSCAN/);
  });

  test("accepts fast indexed Postgres EXPLAIN JSON plan and flags large Seq Scan / slow query", () => {
    const indexScan = analyzePostgresExplain("devices.by_user_id", [
      {
        "QUERY PLAN": [
          {
            "Execution Time": 1.4,
            Plan: {
              "Node Type": "Index Scan",
              "Relation Name": "devices",
              "Actual Rows": 2,
            },
          },
        ],
      },
    ]);
    expect(indexScan.ok).toBe(true);

    const badSeqScan = analyzePostgresExplain("devices.by_user_id", [
      {
        "QUERY PLAN": [
          {
            "Execution Time": 145,
            Plan: {
              "Node Type": "Seq Scan",
              "Relation Name": "devices",
              "Actual Rows": 5000,
            },
          },
        ],
      },
    ]);
    expect(badSeqScan.ok).toBe(false);
    expect(badSeqScan.issues).toHaveLength(2);
  });
});
