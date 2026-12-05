# SWAAS / TrailGuard — PostgreSQL & Supabase Data Model

**Status:** Migration Blueprint (Target Architecture)  
**Source of Truth (Current Models):** `backend/models/*.js` (14 Mongoose schemas)  
**Architectural Invariants:** [AGENTS.md](../../AGENTS.md) · [SECURITY_AUDIT.md](../../SECURITY_AUDIT.md)

---

## 1. Domain Overview & Tier Placement

TrailGuard is an incident-coordination and safety telemetry platform, **not** a continuous cloud health data lake:

1. **Tier 1 (ESP32-S3 Wearable):** Samples vitals (`MAX30100`/`MAX30102`), kinematics (`MPU6050`), environment, and GNSS (`NEO-6M`), signing payloads with pre-provisioned Ed25519 hardware keys.
2. **Tier 2 (Mobile Companion — Local-First):** Stores continuous 7-day rolling telemetry locally on-device (`mobile/src/lib/localTelemetryBuffer.js`), releasing bounded telemetry slices to the cloud only during authorized emergencies (`<= 6h` pre-incident window, capped at 100 readings per sensor type) or explicit user consent (`HistoryShareRequest`).
3. **Tier 3 (Cloud Persistence — Target PostgreSQL / Supabase):** Stores identities, hardware key registries, ephemeral emergency coordination sessions, single-use replay/WebSocket tokens, fail-closed security audit logs, and bounded incident telemetry.
4. **Tier 4 (Rescue Web Dashboard):** Consumes REST APIs and single-use WebSocket tickets via strict RBAC (`citizen`, `responder`, `coordinator`, `admin`).

---

## 2. Entity-Relationship Diagram (PostgreSQL Target)

```mermaid
erDiagram
    users ||--o{ devices : "owns (user_id)"
    users ||--o{ device_pairings : "initiates"
    users ||--o{ emergency_sessions : "triggers"
    users ||--o{ emergency_session_responders : "assigned_as"
    users ||--o{ audit_logs : "performs (actor_id)"
    users ||--o{ websocket_tickets : "authenticates"
    users ||--o{ history_share_requests : "targets / requests"

    devices ||--o{ device_auth_nonces : "prevents replay"
    devices ||--o{ device_pairings : "paired via"
    devices ||--o{ emergency_sessions : "originates"
    devices ||--o{ risk_assessments : "evaluated for"
    devices ||--o{ fall_events : "detects"
    devices ||--o{ vitals_readings : "reports"
    devices ||--o{ environment_readings : "reports"
    devices ||--o{ location_readings : "reports"
    devices ||--o{ history_share_requests : "scoped to"

    emergency_sessions ||--|{ emergency_session_responders : "grants timed access"
    emergency_sessions ||--o{ risk_assessments : "correlates"

    users {
        uuid id PK
        text legacy_mongo_id UK
        text username
        text email UK
        user_role role
        auth_provider auth_provider
        boolean profile_complete
    }

    devices {
        uuid id PK
        text device_id UK
        uuid user_id FK
        device_state state
        device_status status
        text public_key
        integer key_version
    }

    emergency_sessions {
        uuid id PK
        uuid session_id UK
        uuid user_id FK
        text device_id FK
        emergency_trigger_type trigger_type
        emergency_status status
        timestamptz expires_at
    }

    emergency_session_responders {
        uuid id PK
        uuid emergency_session_id FK
        uuid responder_id FK
        timestamptz access_expires_at
    }

    audit_logs {
        uuid id PK
        uuid audit_id UK
        uuid actor_id FK
        actor_role actor_role
        audit_action action
        text target_resource
        timestamptz timestamp
    }

    history_share_requests {
        uuid id PK
        uuid request_id UK
        text device_id FK
        uuid target_user_id FK
        uuid requested_by_user_id FK
        history_share_status status
        timestamptz expires_at
    }
```

---

## 3. MongoDB Model to PostgreSQL Table Mapping

All 14 Mongoose collections in `backend/models/` translate cleanly to 15 normalized PostgreSQL tables (splitting the embedded `EmergencySession.activeResponders` subdocument array into `emergency_session_responders` for relational foreign keys and Row-Level Security enforcement):

| Source Mongoose Model | Target PostgreSQL Table | Primary Key | Ephemeral / Retention Rule | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `User` | `users` | `id (uuid)` | Permanent (until account deletion) | Integrates with `auth.users` in Supabase or local `password_hash` |
| `Device` | `devices` | `id (uuid)` | Permanent | `device_id` is uppercase, unique, immutable hardware ID |
| `DevicePairing` | `device_pairings` | `id (uuid)` | Purged at `purge_at` | Stores `bootstrap_token_hash` and `nonce_hash`; max 5 attempts |
| `DeviceAuthNonce` | `device_auth_nonces` | `id (uuid)` | Purged at `expires_at` | Compound unique `(device_id, nonce_hash)` anti-replay guard |
| `EmergencySession` | `emergency_sessions` | `id (uuid)` | Purged 48h after creation (`expires_at`) | Public API exposes opaque `session_id` UUID, never internal PK/Mongo `_id` |
| *(Embedded)* `activeResponders` | `emergency_session_responders` | `id (uuid)` | Cascades on `emergency_sessions` delete | Normalizes responder `access_expires_at` for SQL RLS policies |
| `RiskAssessment` | `risk_assessments` | `id (uuid)` | Operational / linked to device & session | Stores `sensor_snapshot` JSONB + `confidence_score` `[0, 1]` |
| `HistoryShareRequest` | `history_share_requests` | `id (uuid)` | Purged 24h after creation (`expires_at`) | Consent-gated slice (`<= 200` readings/sensor) from mobile 7-day buffer |
| `WebSocketTicket` | `websocket_tickets` | `id (uuid)` | Single-use; purged after `60s` (`expires_at`) | Atomically consumed via `DELETE ... RETURNING` or `UPDATE` lock |
| `AuditLog` | `audit_logs` | `id (uuid)` | Immutable append-only | Fail-closed: failed write throws `AUDIT_FAILURE` (HTTP 500) |
| `FallEvent` | `fall_events` | `id (uuid)` | Operational safety log | Impact (`total_acceleration`, `tilt_angle`), severity, resolution status |
| `VitalsReading` | `vitals_readings` | `id (uuid)` | Bounded incident/window telemetry | Heart rate (bpm), SpO2 (%), `ir_samples` (`integer[]` / `double precision[]`) |
| `EnvironmentReading` | `environment_readings` | `id (uuid)` | Bounded incident/window telemetry | Temperature (°C), humidity (`0..100`), pressure (`900..1100` hPa) |
| `LocationReading` | `location_readings` | `id (uuid)` | Bounded incident/window telemetry | Validated WGS84 `latitude` (`-90..90`), `longitude` (`-180..180`) |
| `PhoneOtp` | `phone_otps` | `id (uuid)` | Purged at `expires_at` | Unique `phone_number`, hashed OTP (`code_hash`) |

---

## 4. Architectural & Security Invariants in PostgreSQL

1. **Zero Exposure of Sensitive Columns:**
   - `users.password_hash`, `devices.public_key`, `devices.bootstrap_token_hash`, `device_pairings.bootstrap_token_hash`, `device_pairings.nonce_hash`, and `emergency_sessions.encrypted_dossier` mirror Mongoose `select: false` behavior via explicit column projections in API queries and strict RLS / column-level `REVOKE` for `authenticated` clients.
2. **Opaque Public Identifiers:**
   - Public routes expose `session_id` (`emergency_sessions`), `request_id` (`history_share_requests`), `assessment_id` (`risk_assessments`), and `audit_id` (`audit_logs`) rather than internal database surrogates or `legacy_mongo_id`.
3. **Fail-Closed Audit Guarantee:**
   - `audit_logs` prohibits `UPDATE` and `DELETE` via database triggers and grants. Any read of `emergency_sessions` historical telemetry or `history_share_requests` snapshots executes an `INSERT INTO audit_logs` inside a transaction or prior blocking call before querying PHI.
4. **Ephemeral TTL Cleanup Parity:**
   - MongoDB's `expireAfterSeconds: 0` TTL indexes are replaced by scheduled PostgreSQL cleanup jobs (`pg_cron` every minute for `websocket_tickets`/`device_auth_nonces`, and every 15 minutes for `emergency_sessions`, `history_share_requests`, `device_pairings`, and `phone_otps`).
