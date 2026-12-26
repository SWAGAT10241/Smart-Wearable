# SWAAS Multi-Database Horizontal Scaling Architecture

**Branch:** `SWAAS`  
**Status:** Phases 1–5 implemented & unit-tested (manual `pg` install + DB provisioning pending)

---

## 1. Architecture Overview

SWAAS splits persistence by workload so no single database becomes a scaling bottleneck, while preserving all 7 Zero-Tolerance invariants (local-first privacy, 6-hour emergency bound, fail-closed audit logs, Ed25519 device auth, ephemeral TTLs, session-scoped real-time delivery, and structured redaction).

```mermaid
flowchart TD
    M["Mobile Companion App<br/>(SQLite/SQLCipher 7-day buffer)"] -->|"Emergency Only (6h max, 100/sensor cap)"| API["SWAAS Backend API Nodes"]
    API --> R["1. Redis / Valkey<br/>(Pub/Sub, Cache, Rate-Limit)"]
    API --> PG["2. PostgreSQL<br/>(ACID Core + Outbox)"]
    API --> MG["3. MongoDB<br/>(EmergencySession TTL, Risk, Fall)"]
    PG -->|"Async OutboxRelay + CircuitBreaker"| ES["4. Search / Log Sink<br/>(Elasticsearch / OpenSearch / Loki)"]
    PG -->|"pgvector (HNSW cosine)"| VDB["5. Vector RAG Layer<br/>(knowledge_documents)"]
```

---

## 2. Database Responsibilities Matrix

| Layer | Engine | Role in SWAAS | Implementation |
| :--- | :--- | :--- | :--- |
| **1. Fast State & Pub/Sub** | **Redis / Valkey** | Cross-instance WebSocket pub/sub, shared `responseCache`, shared `express-rate-limit` counters | [redisPubSub.js](../../backend/realtime/redisPubSub.js), [responseCache.js](../../backend/middleware/responseCache.js), [rateLimiter.js](../../backend/middleware/rateLimiter.js) |
| **2. ACID Relational Core** | **PostgreSQL** | `users`, `devices`, `device_pairings`, `history_share_requests`, append-only fail-closed `audit_logs`, `outbox_events` | [001_initial_core.sql](../../backend/db/postgres/migrations/001_initial_core.sql), [postgres.js](../../backend/config/postgres.js) |
| **3. Flexible Incidents** | **MongoDB** | `EmergencySession` (48h TTL), `RiskAssessment`, `FallEvent` (existing core store) | [db.js](../../backend/config/db.js) |
| **4. Async Search & Logs** | **Elasticsearch / OpenSearch / Loki** | Redacted NDJSON bulk or JSON webhook sink fed asynchronously via `OutboxRelay` with `CircuitBreaker` isolation | [searchSinkService.js](../../backend/services/searchSinkService.js) |
| **5. Vector DB (RAG)** | **PostgreSQL `pgvector`** | Non-PII safety guides, rescue protocols, first aid, and redacted incident playbooks (`VECTOR(1536)` + HNSW index) | [002_vector_rag.sql](../../backend/db/postgres/migrations/002_vector_rag.sql), [vectorSearchService.js](../../backend/services/vectorSearchService.js) |
| **6. Edge Time-Series** | **Mobile SQLite / SQLCipher** | 7-day rolling on-device telemetry; cloud export strictly capped to preceding 6 hours and max 100 readings per sensor type | [telemetryDossierStore.js](../../mobile/src/lib/telemetryDossierStore.js), [localTelemetryBuffer.js](../../mobile/src/lib/localTelemetryBuffer.js) |

> **Why Cassandra is omitted:** Continuous background cloud telemetry is prohibited by SWAAS's local-first privacy invariant. High-frequency 7-day telemetry stays on the mobile device; Cassandra or TimescaleDB should only be reconsidered if opt-in cloud streaming is approved in the future.

---

## 3. Environment Configuration

All new multi-DB settings are optional so MongoDB-only deployments continue running unchanged. See [backend/.env.example](../../backend/.env.example) and [backend/config/env.js](../../backend/config/env.js):

```env
# Redis (TLS & ACL supported for Upstash / Valkey)
REDIS_HOST=
REDIS_PORT=6379
REDIS_USERNAME=
REDIS_PASSWORD=
REDIS_TLS=false

# PostgreSQL / pgvector
POSTGRES_URI=
POSTGRES_MAX_POOL_SIZE=15
POSTGRES_SSL=false

# Async Search / Log Sink
SEARCH_SINK_URL=
SEARCH_SINK_INDEX=swaas-events
SEARCH_SINK_API_KEY=
SEARCH_SINK_FORMAT=ndjson
```

---

## 4. Rollout Phases & Test Verification

| Phase | Scope | Key Files | Verified Tests |
| :--- | :--- | :--- | :--- |
| **Phase 1** | Redis TLS/SNI, ACL AUTH, `pubSocket` backoff reconnect, shared cache & rate-limit adapters | `redisPubSub.js`, `responseCache.js`, `rateLimiter.js` | `redisPubSub`, `socketManager`, `responseCache`, `rateLimiter` (**27/27 passed**) |
| **Phase 2** | PostgreSQL ACID core schema + lazy pool manager (`postgresManager`) | `001_initial_core.sql`, `postgres.js` | `postgresConfig`, `outboxEventService` (**5/5 passed**) |
| **Phase 3** | Redacted, circuit-broken async search/log sink for `OutboxRelay` | `searchSinkService.js` | `searchSinkService`, `outboxEventService`, `circuitBreaker` (**8/8 passed**) |
| **Phase 4** | `pgvector` RAG schema + provider-agnostic `vectorSearchService` | `002_vector_rag.sql`, `vectorSearchService.js` | `vectorSearchService`, `postgresConfig`, `searchSinkService` (**11/11 passed**) |
| **Phase 5** | Mobile 7-day rolling buffer + strict 6h / 100-sample emergency export cap | `localTelemetryBuffer.js`, `localTelemetryBuffer.test.js` | `check-syntax.js` (**55/55 files**) + `node --test` (**1/1 passed**) |

---

## 5. Manual Activation Steps (PostgreSQL Live Setup)

1. Install the PostgreSQL driver in `backend/`:
   ```bash
   cd backend && pnpm add pg
   ```
2. Set `POSTGRES_URI` in `backend/.env` (and optional `REDIS_*` / `SEARCH_SINK_*` values).
3. Apply both SQL migrations:
   ```bash
   psql "$POSTGRES_URI" -f backend/db/postgres/migrations/001_initial_core.sql
   psql "$POSTGRES_URI" -f backend/db/postgres/migrations/002_vector_rag.sql
   ```
