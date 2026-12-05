# TrailGuard / SWAAS — MongoDB to PostgreSQL / Supabase Migration Plan

This document specifies the zero-downtime, non-destructive migration strategy from the current MongoDB / Mongoose persistence layer (`backend/models/`, 14 collections) to the normalized PostgreSQL 15+ / Supabase schema defined in [schema.md](./schema.md) and secured by [rls-policies.md](./rls-policies.md).

> **Safety & Privacy Notice:** This plan contains architectural DDL/migration guidance only—no credentials, API keys, or PII. All migration steps strictly preserve TrailGuard's zero-tolerance invariants in `AGENTS.md` (fail-closed audit logging, cryptographic device verification, ephemeral TTL retention, and zero destructive database drops).

---

## 1. Migration Strategy Overview

Because TrailGuard coordinates live emergency SOS sessions and fall alerts, downtime or split-brain authentication is unacceptable. The migration follows a **5-phase Expand-and-Contract (Zero-Downtime Dual-Write)** strategy:

```mermaid
flowchart LR
    P1["Phase 1<br/>Provision Schema & RLS"] --> P2["Phase 2<br/>Dual-Write Adapter<br/>(Read: MongoDB)"]
    P2 --> P3["Phase 3<br/>Idempotent FK Backfill<br/>(legacy_mongo_id)"]
    P3 --> P4["Phase 4<br/>Parity & Shadow-Read<br/>Verification"]
    P4 --> P5["Phase 5<br/>Controlled Cutover<br/>& Safe Rollback"]
```

### Key Architectural Translations

| Mongoose Feature | PostgreSQL / Supabase Equivalent | Migration Consideration |
| :--- | :--- | :--- |
| `ObjectId` (`_id`) | `uuid` primary key (`gen_random_uuid()`) + `legacy_mongo_id text UNIQUE` | Existing UUID fields (`sessionId`, `auditId`, `requestId`, `assessmentId`) map directly or preserve lookup via `legacy_mongo_id`. |
| `EmergencySession.activeResponders[]` | Normalized `emergency_session_responders` table | 1 Mongoose document produces `1` row in `emergency_sessions` + `N` rows in `emergency_session_responders`. |
| MongoDB TTL indexes (`expireAfterSeconds: 0`) | `expires_at` / `purge_at` + `pg_cron` scheduled cleanup + active query filters | Always filter `expires_at > now()` in queries and RLS; `pg_cron` sweeps asynchronously just like MongoDB's 60s TTL monitor. |
| Mongoose `select: false` (`password`, `publicKey`, `bootstrapTokenHash`, `encryptedDossier`) | Column-level `REVOKE SELECT (...)` + restricted RPCs | Backend service uses explicit column projections; client roles (`anon`, `authenticated`) have column privileges revoked. |
| Atomic `findOneAndUpdate` (`WebSocketTicket`, `DevicePairing`, `DeviceAuthNonce`) | Single-statement `UPDATE ... WHERE ... RETURNING *` or `INSERT ... ON CONFLICT DO NOTHING` | Guarantees single-use WebSocket tickets and strict nonce replay prevention under concurrency. |

---

## 2. Phase 1 — Target Schema & Security Provisioning

Provision the target PostgreSQL / Supabase database completely before routing any application traffic:

1. Apply extensions, enums, 15 tables, constraints, indexes, and the `trg_audit_logs_immutable` trigger (`prevent_audit_log_mutation()`) from [schema.md](./schema.md).
2. Enable and force Row-Level Security across all 15 tables and deploy helper functions/policies from [rls-policies.md](./rls-policies.md).
3. Configure `pg_cron` jobs for TTL expiration across `websocket_tickets`, `device_auth_nonces`, `phone_otps`, `device_pairings`, `history_share_requests`, and `emergency_sessions`.
4. Verify connection pooling (Supavisor / PgBouncer transaction mode) and TLS enforcement (`sslmode=verify-full`) without connecting production reads yet.

---

## 3. Phase 2 — Dual-Write Application Adapter

Introduce a database repository abstraction behind feature flags in `backend/config/env.js`:

- `DB_WRITE_MODE`: `mongo` (default) → `dual` → `postgres`
- `DB_READ_MODE`: `mongo` (default) → `shadow` → `postgres`

### Dual-Write Rules & Safety Invariants

1. **Fail-Closed Audit Logging (Invariant 3):**
   - When `DB_WRITE_MODE=dual`, audit writes (`AuditLog` / `audit_logs`) must succeed in the authoritative store **before** any protected health or location query returns data.
   - If the target audit insert fails during emergency historical inspection, immediately throw `AUDIT_FAILURE` (HTTP 500) and return zero records. Never swallow audit write errors.
2. **Atomic Ephemeral Tokens & Nonces (Invariants 4 & 5):**
   - During `dual` mode, consume single-use tokens (`websocket_tickets`, `device_auth_nonces`, `device_pairings`) against the single authoritative source (`DB_READ_MODE`) first so a ticket or nonce cannot be replayed once on MongoDB and once on PostgreSQL.
   - Mirror writes asynchronously or synchronously depending on consistency criticality:
     - **Synchronous dual-write:** `users`, `devices`, `device_pairings`, `emergency_sessions`, `emergency_session_responders`, `history_share_requests`, `audit_logs`.
     - **Single-authoritative ephemeral state (cut over atomically at Phase 5):** `websocket_tickets` (60s TTL), `device_auth_nonces` (±5 min replay window), `phone_otps`.
3. **Structured Redacted Logging (Invariant 7):**
   - Dual-write mismatch or lag warnings logged through `backend/utils/logger.js` must redact `password_hash`, `public_key`, `bootstrap_token_hash`, `nonce_hash`, `ticket`, `latitude`, `longitude`, `heart_rate`, `spo2`, and phone numbers.

---

## 4. Phase 3 — FK-Ordered Idempotent Backfill

Run an offline/background batch worker that reads from MongoDB using cursor pagination (`_id > lastId`, batch size 500) and writes to PostgreSQL using `legacy_mongo_id` for idempotency.

### Strict Topological Execution Order

Because PostgreSQL enforces foreign-key integrity, collections **must** be backfilled in dependency order:

| Order | Source MongoDB Collection | Target PostgreSQL Table(s) | Parent Dependencies | Backfill Policy |
| :---: | :--- | :--- | :--- | :--- |
| **1** | `users` | `users` | None | Upsert on `legacy_mongo_id` (sync mutable profile fields) |
| **2** | `devices` | `devices` | `users` | Resolve `user_id` via `users.legacy_mongo_id`; preserve `public_key` & `key_version` |
| **3** | `devicepairings` | `device_pairings` | `devices`, `users` | Skip rows where `purge_at <= now()` |
| **4** | `emergencysessions` | `emergency_sessions` | `devices`, `users` | Skip rows where `expires_at <= now()`; preserve UUID `session_id` |
| **5** | `emergencysessions` (`activeResponders[]`) | `emergency_session_responders` | `emergency_sessions`, `users` | Unnest array into composite `(emergency_session_id, responder_id)` rows |
| **6** | `riskassessments` | `risk_assessments` | `devices`, `users`, `emergency_sessions` | Resolve optional `emergency_session_id` FK |
| **7** | `historysharerequests` | `history_share_requests` | `devices`, `users` | Skip rows where `expires_at <= now()` |
| **8** | `auditlogs` | `audit_logs` | `users` (`actor_id`) | **`ON CONFLICT (legacy_mongo_id) DO NOTHING`** (immutable table trigger forbids updates) |
| **9** | `fallevents`, `vitalsreadings`, `environmentreadings`, `locationreadings` | `fall_events`, `vitals_readings`, `environment_readings`, `location_readings` | `devices`, `users` | Backfill only within active retention/incident policy window; `ON CONFLICT DO NOTHING` |
| **—** | `websockettickets`, `deviceauthnonces`, `phoneotps` | `websocket_tickets`, `device_auth_nonces`, `phone_otps` | — | **Do NOT batch backfill.** Ephemeral TTLs (seconds/minutes) expire naturally; switch atomically on cutover. |

### Idempotent Backfill Pattern (Reference SQL)

```sql
-- Example: Immutable AuditLog backfill (never updates existing rows)
INSERT INTO audit_logs (
  audit_id,
  actor_id,
  actor_role,
  action,
  target_resource,
  ip_address,
  user_agent,
  metadata,
  timestamp,
  legacy_mongo_id
)
VALUES ($1, $2, $3::actor_role, $4::audit_action, $5, $6, $7, $8::jsonb, $9, $10)
ON CONFLICT (legacy_mongo_id) DO NOTHING;
```

```sql
-- Example: Unnesting EmergencySession.activeResponders[]
INSERT INTO emergency_session_responders (
  emergency_session_id,
  responder_id,
  joined_at,
  access_expires_at
)
SELECT
  es.id,
  u.id,
  $3::timestamptz,
  $4::timestamptz
FROM emergency_sessions es
JOIN users u ON u.legacy_mongo_id = $2
WHERE es.legacy_mongo_id = $1
ON CONFLICT (emergency_session_id, responder_id) DO UPDATE
  SET access_expires_at = EXCLUDED.access_expires_at;
```

---

## 5. Phase 4 — Parity & Shadow-Read Verification

Before changing authoritative reads to PostgreSQL, validate full equivalence across all environments:

### 1. Structural & Count Parity Checks

Run read-only verification comparing MongoDB non-expired document counts against PostgreSQL rows:

```sql
-- PostgreSQL parity summary check
SELECT 'users' AS table_name, count(*) AS row_count FROM users
UNION ALL
SELECT 'devices', count(*) FROM devices
UNION ALL
SELECT 'emergency_sessions_active', count(*) FROM emergency_sessions WHERE expires_at > now()
UNION ALL
SELECT 'emergency_session_responders', count(*) FROM emergency_session_responders
UNION ALL
SELECT 'risk_assessments', count(*) FROM risk_assessments
UNION ALL
SELECT 'history_share_requests_active', count(*) FROM history_share_requests WHERE expires_at > now()
UNION ALL
SELECT 'audit_logs', count(*) FROM audit_logs;
```

### 2. Shadow-Read Validation (`DB_READ_MODE=shadow`)

- Primary response continues to be served from MongoDB.
- Express services asynchronously query PostgreSQL in parallel for read endpoints (`GET /api/emergency/sessions/active`, `GET /api/emergency/sessions/:sessionId`, device ownership checks).
- Compare canonical fields (`sessionId`, `status`, `deviceId`, `userId`, `state`, responder counts) in memory.
- Any discrepancy emits a structured redacted counter metric and mismatch ID (`session_id` / `device_id`) without logging sensitive vitals or coordinates.
- Exit criterion: **0 parity mismatches** across 24–48 hours of traffic, including simulated SOS triggers, responder assignment, and 6-hour historical replay audit queries.

### 3. Security & Immutability Verification

- Confirm `UPDATE audit_logs ...` and `DELETE FROM audit_logs ...` fail with exception (`audit_logs is append-only`).
- Confirm `GET /api/emergency/sessions/:sessionId/historical` returns HTTP `500 AUDIT_FAILURE` when `audit_logs` insert fails in PostgreSQL test harness.
- Confirm historical queries strictly enforce `timestamp >= historical_window_start` (6h cap) and `LIMIT 100` per sensor type.

---

## 6. Phase 5 — Controlled Cutover & Non-Destructive Rollback

### Cutover Sequence

1. **Freeze Schema Changes:** Confirm Phase 4 parity is 100% green and `pg_cron` TTL jobs are active.
2. **Switch Authoritative Reads (`DB_READ_MODE=postgres`):**
   - Deploy canary instance / traffic slice with `DB_READ_MODE=postgres` and `DB_WRITE_MODE=dual`.
   - Include atomic single-use `websocket_tickets`, `device_auth_nonces`, and `phone_otps` on PostgreSQL at cutover (old 60s tickets expire immediately; active WebSocket connections remain unaffected).
3. **Monitor Key SLIs (15–60 min):**
   - `POST /api/emergency/ws-ticket` latency & consumption success rate.
   - Ed25519 signature verification & `device_auth_nonces` uniqueness checks.
   - Fail-closed `audit_logs` write latency (`p99 < 50ms`).
   - WebSocket `/live` session-scoped broadcast delivery.
4. **Disable Dual-Write (`DB_WRITE_MODE=postgres`):**
   - Once PostgreSQL read/write stability is confirmed over the full TTL cycle (48 hours for active emergency sessions), switch `DB_WRITE_MODE=postgres`.
   - Retain MongoDB snapshots in read-only archival standby until compliance sign-off (never run `dropDatabase`, `dropCollection`, `DROP TABLE`, or `TRUNCATE`).

### Non-Destructive Rollback Procedure

If elevated error rates, latency regressions, or parity anomalies occur during Phase 5:

1. **While `DB_WRITE_MODE=dual` is still active:**
   - Immediately toggle `DB_READ_MODE=mongo` via environment config and restart/reload backend workers.
   - Zero data loss occurs because all Phase 5 writes continued syncing to MongoDB.
2. **If `DB_WRITE_MODE=postgres` was already enabled:**
   - Pause new writes briefly or re-enable `DB_WRITE_MODE=dual` and run an incremental delta sync (`updated_at >= cutover_timestamp`) from PostgreSQL back to MongoDB before flipping `DB_READ_MODE=mongo`.
   - Inspect redacted logs (`backend/utils/logger.js`) and `audit_logs` to diagnose root cause before retrying cutover.
