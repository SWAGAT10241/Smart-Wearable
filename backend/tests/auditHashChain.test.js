const {
  GENESIS_HASH,
  computeAuditEntryHash,
  verifyAuditChain,
} = require("../utils/auditHashChain");

describe("auditHashChain utility", () => {
  const baseEntry = (overrides = {}) => ({
    auditId: "audit-1",
    actorId: "507f1f77bcf86cd799439011",
    actorRole: "responder",
    action: "HISTORICAL_VITALS_REQUESTED",
    targetResource: "EmergencySession:sess-1",
    ipAddress: "127.0.0.1",
    userAgent: "jest",
    metadata: { b: 2, a: 1 },
    timestamp: new Date("2026-12-27T06:00:00.000Z"),
    ...overrides,
  });

  test("produces deterministic hashes regardless of metadata key order", () => {
    const h1 = computeAuditEntryHash(baseEntry({ metadata: { b: 2, a: 1 } }), GENESIS_HASH);
    const h2 = computeAuditEntryHash(baseEntry({ metadata: { a: 1, b: 2 } }), GENESIS_HASH);
    expect(h1).toBe(h2);
    expect(h1).toMatch(/^[0-9a-f]{64}$/);
  });

  test("verifies a valid hash-chained sequence from GENESIS_HASH", () => {
    const e1Base = baseEntry({ auditId: "a1" });
    const e1 = { ...e1Base, prevHash: GENESIS_HASH, entryHash: computeAuditEntryHash(e1Base, GENESIS_HASH) };

    const e2Base = baseEntry({ auditId: "a2", action: "EMERGENCY_SESSION_ACCESSED" });
    const e2 = { ...e2Base, prevHash: e1.entryHash, entryHash: computeAuditEntryHash(e2Base, e1.entryHash) };

    expect(verifyAuditChain([e1, e2])).toEqual({
      valid: true,
      checkedCount: 2,
      brokenIndex: -1,
      reason: null,
    });
  });

  test("detects tampered entry content", () => {
    const e1Base = baseEntry({ auditId: "a1" });
    const e1 = { ...e1Base, prevHash: GENESIS_HASH, entryHash: computeAuditEntryHash(e1Base, GENESIS_HASH) };

    const tampered = { ...e1, metadata: { a: 999, b: 2 } };
    expect(verifyAuditChain([tampered])).toEqual({
      valid: false,
      checkedCount: 0,
      brokenIndex: 0,
      reason: "ENTRY_HASH_MISMATCH",
    });
  });

  test("detects deleted or reordered entries via prevHash mismatch", () => {
    const e1Base = baseEntry({ auditId: "a1" });
    const e1 = { ...e1Base, prevHash: GENESIS_HASH, entryHash: computeAuditEntryHash(e1Base, GENESIS_HASH) };

    const e2Base = baseEntry({ auditId: "a2" });
    const e2 = { ...e2Base, prevHash: e1.entryHash, entryHash: computeAuditEntryHash(e2Base, e1.entryHash) };

    expect(verifyAuditChain([e2])).toEqual({
      valid: false,
      checkedCount: 0,
      brokenIndex: 0,
      reason: "PREV_HASH_MISMATCH",
    });
  });
});
