-- TrailGuard / SWAAS — Phase 1 Polyglot Persistence Schema (PostgreSQL + TimescaleDB)
-- Initializes relational identity/audit tables, time-series hypertables, and the
-- Transactional Outbox table used to prevent dual-write split-brain across stores.

CREATE EXTENSION IF NOT EXISTS timescaledb;
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Relational Users & RBAC (target system of record for identity)
CREATE TABLE IF NOT EXISTS users (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email           TEXT NOT NULL UNIQUE,
  username        TEXT NOT NULL,
  role            TEXT NOT NULL DEFAULT 'citizen'
                  CHECK (role IN ('citizen', 'responder', 'coordinator', 'admin')),
  phone_number    TEXT,
  emergency_contact_name  TEXT,
  emergency_contact_phone TEXT,
  height_cm       NUMERIC(5,2),
  weight_kg       NUMERIC(5,2),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Immutable Append-Only Audit Log (Invariant 3: Fail-Closed)
CREATE TABLE IF NOT EXISTS audit_logs (
  id              BIGSERIAL PRIMARY KEY,
  event_id        UUID NOT NULL UNIQUE,
  actor_user_id   TEXT NOT NULL,
  action          TEXT NOT NULL,
  resource_type   TEXT NOT NULL,
  resource_id     TEXT,
  request_id      TEXT,
  metadata        JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE OR REPLACE FUNCTION prevent_audit_log_mutation()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'audit_logs is append-only and cannot be mutated';
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_audit_logs_immutable ON audit_logs;
CREATE TRIGGER trg_audit_logs_immutable
  BEFORE UPDATE OR DELETE ON audit_logs
  FOR EACH ROW
  EXECUTE FUNCTION prevent_audit_log_mutation();

-- 3. Time-Series Vitals Hypertable (Emergency-Bounded Cloud Window)
CREATE TABLE IF NOT EXISTS telemetry_vitals (
  recorded_at     TIMESTAMPTZ NOT NULL,
  event_id        UUID NOT NULL,
  device_id       TEXT NOT NULL,
  session_id      TEXT,
  heart_rate      SMALLINT,
  spo2            NUMERIC(5,2),
  temperature_c   NUMERIC(5,2),
  humidity_pct    NUMERIC(5,2),
  pressure_hpa    NUMERIC(7,2),
  PRIMARY KEY (device_id, recorded_at, event_id)
);

SELECT create_hypertable('telemetry_vitals', 'recorded_at', if_not_exists => TRUE);
SELECT add_retention_policy('telemetry_vitals', INTERVAL '7 days', if_not_exists => TRUE);

-- 4. Time-Series Location Breadcrumbs Hypertable
CREATE TABLE IF NOT EXISTS telemetry_locations (
  recorded_at     TIMESTAMPTZ NOT NULL,
  event_id        UUID NOT NULL,
  device_id       TEXT NOT NULL,
  session_id      TEXT,
  latitude        DOUBLE PRECISION NOT NULL,
  longitude       DOUBLE PRECISION NOT NULL,
  altitude_m      DOUBLE PRECISION,
  accuracy_m      DOUBLE PRECISION,
  speed_mps       DOUBLE PRECISION,
  PRIMARY KEY (device_id, recorded_at, event_id)
);

SELECT create_hypertable('telemetry_locations', 'recorded_at', if_not_exists => TRUE);
SELECT add_retention_policy('telemetry_locations', INTERVAL '7 days', if_not_exists => TRUE);

-- 5. Transactional Outbox Table (Reliable Multi-DB Propagation)
CREATE TABLE IF NOT EXISTS outbox_events (
  event_id        UUID PRIMARY KEY,
  aggregate_type  TEXT NOT NULL,
  aggregate_id    TEXT NOT NULL,
  event_type      TEXT NOT NULL,
  payload         JSONB NOT NULL,
  status          TEXT NOT NULL DEFAULT 'pending'
                  CHECK (status IN ('pending', 'published', 'failed')),
  retry_count     INTEGER NOT NULL DEFAULT 0,
  last_error      TEXT,
  available_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  published_at    TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_outbox_pending
  ON outbox_events (status, available_at)
  WHERE status = 'pending';
