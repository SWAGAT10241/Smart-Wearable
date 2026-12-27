const crypto = require("crypto");

const GENESIS_HASH = "0".repeat(64);

/**
 * Recursively sorts object keys for deterministic canonical JSON serialization.
 */
function canonicalizeValue(value) {
  if (value === null || value === undefined) return null;
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.map(canonicalizeValue);
  if (typeof value === "object") {
    if (typeof value.toHexString === "function") {
      return value.toHexString();
    }
    const sorted = {};
    for (const key of Object.keys(value).sort()) {
      const normalized = canonicalizeValue(value[key]);
      if (normalized !== undefined) {
        sorted[key] = normalized;
      }
    }
    return sorted;
  }
  return value;
}

/**
 * Computes the SHA-256 hash for an AuditLog entry linked to the previous hash.
 */
function computeAuditEntryHash(entry, prevHash = GENESIS_HASH) {
  const payload = canonicalizeValue({
    prevHash: prevHash || GENESIS_HASH,
    auditId: String(entry.auditId || ""),
    actorId: entry.actorId ? String(entry.actorId) : "",
    actorRole: String(entry.actorRole || ""),
    action: String(entry.action || ""),
    targetResource: String(entry.targetResource || ""),
    ipAddress: String(entry.ipAddress || ""),
    userAgent: String(entry.userAgent || ""),
    metadata: entry.metadata || {},
    timestamp: entry.timestamp instanceof Date ? entry.timestamp : new Date(entry.timestamp || 0),
  });

  return crypto.createHash("sha256").update(JSON.stringify(payload)).digest("hex");
}

/**
 * Verifies integrity of an ordered sequence of AuditLog entries (oldest to newest).
 */
function verifyAuditChain(entries = [], { initialPrevHash = GENESIS_HASH } = {}) {
  let expectedPrevHash = initialPrevHash || GENESIS_HASH;

  for (let i = 0; i < entries.length; i += 1) {
    const entry = entries[i];
    if (!entry || typeof entry !== "object") {
      return { valid: false, checkedCount: i, brokenIndex: i, reason: "INVALID_ENTRY" };
    }
    if (entry.prevHash !== expectedPrevHash) {
      return { valid: false, checkedCount: i, brokenIndex: i, reason: "PREV_HASH_MISMATCH" };
    }
    const expectedHash = computeAuditEntryHash(entry, expectedPrevHash);
    if (entry.entryHash !== expectedHash) {
      return { valid: false, checkedCount: i, brokenIndex: i, reason: "ENTRY_HASH_MISMATCH" };
    }
    expectedPrevHash = entry.entryHash;
  }

  return { valid: true, checkedCount: entries.length, brokenIndex: -1, reason: null };
}

module.exports = {
  GENESIS_HASH,
  canonicalizeValue,
  computeAuditEntryHash,
  verifyAuditChain,
};
