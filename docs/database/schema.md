# SWAAS / TrailGuard — PostgreSQL / Supabase SQL Schema

**Target Engine:** PostgreSQL 15+ / Supabase  
**Companion Docs:** [data-model.md](./data-model.md) · [migration.md](./migration.md) · [rls-policies.md](./rls-policies.md)

---

## 1. Extensions & Custom Enum Types

```sql
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "citext";

CREATE TYPE user_role AS ENUM ('citizen', 'responder', 'coordinator', 'admin');
CREATE TYPE actor_role AS ENUM ('citizen', 'responder', 'coordinator', 'admin', 'system');
CREATE TYPE auth_provider AS ENUM ('local', 'google');

CREATE TYPE device_state AS ENUM ('UNREGISTERED', 'PROVISIONED', 'PAIRED', 'REVOKED');
CREATE TYPE device_status AS ENUM ('active', 'inactive');
CREATE TYPE pairing_state AS ENUM ('PENDING', 'CONSUMED', 'FAILED', 'EXPIRED');

CREATE TYPE emergency_trigger_type AS ENUM (
  'manual_sos',
  'fall_confirmed',
  'vitals_critical',
  'panic_button'
);

CREATE TYPE emergency_status AS ENUM (
  'active',
  'escalated',
  'resolved',
  'cancelled',
  'expired'
);

CREATE TYPE risk_level AS ENUM ('normal', 'low', 'medium', 'high', 'critical');
CREATE TYPE risk_category AS ENUM (
  'vitals_anomaly',
  'possible_fall',
  'environmental_hazard',
  'inactivity',
  'manual_concern'
);

CREATE TYPE fall_severity AS ENUM ('minor', 'moderate', 'severe');
CREATE TYPE fall_status AS ENUM (
  'detected',
  'confirmed_false_alarm',
  'sos_triggered',
  'resolved'
);

CREATE TYPE history_share_status AS ENUM (
  'pending',
  'approved',
  'rejected',
  'fulfilled',
  'expired'
);

CREATE TYPE audit_action AS ENUM (
  'EMERGENCY_SESSION_CREATED',
  'EMERGENCY_SESSION_ACCESSED',
  'HISTORICAL_VITALS_REQUESTED',
  'DEVICE_PAIRING_INITIATED',
  'DEVICE_CLAIMED',
  'DEVICE_REVOKED',
  'EMERGENCY_STATUS_UPDATED',
  'EMERGENCY_SESSION_RESOLVED',
  'RESPONDER_ASSIGNED',
  'EMERGENCY_LOCATION_UPDATED',
  'EMERGENCY_RISK_UPDATED',
  'USER_ROLE_UPDATED'
);
```

---

## 2. Core Identity, Auth & Hardware Registry Tables

```sql
-- Users (maps 1:1 to auth.users.id when Supabase Auth is active)
CREATE TABLE users (
  id                       uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  legacy_mongo_id          text UNIQUE,
  username                 text NOT NULL CHECK (char_length(btrim(username)) > 0),
  email                    citext NOT NULL UNIQUE,
  password_hash            text,
  auth_provider            auth_provider NOT NULL DEFAULT 'local',
  role                     user_role NOT NULL DEFAULT 'citizen',
  google_id                text UNIQUE,
  phone_number             text,
  emergency_contact_phone  text,
  emergency_contact_name   text,
  height                   double precision,
  weight                   double precision,
  profile_complete         boolean NOT NULL DEFAULT false,
  created_at               timestamptz NOT NULL DEFAULT now(),
  updated_at               timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT users_complete_profile_ck CHECK (
    (auth_provider = 'google' AND profile_complete = false)
    OR (
      phone_number IS NOT NULL
      AND emergency_contact_phone IS NOT NULL
      AND emergency_contact_name IS NOT NULL
      AND height IS NOT NULL
      AND weight IS NOT NULL
    )
  )
);

-- Hardware Wearables (ESP32-S3 Ed25519 identity registry)
CREATE TABLE devices (
  id                         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  legacy_mongo_id            text UNIQUE,
  device_id                  text NOT NULL UNIQUE CHECK (device_id = upper(btrim(device_id))),
  device_name                text NOT NULL DEFAULT 'TrailGuard Wearable'
                             CHECK (char_length(btrim(device_name)) BETWEEN 1 AND 50),
  state                      device_state NOT NULL DEFAULT 'UNREGISTERED',
  public_key                 text,
  key_version                integer NOT NULL DEFAULT 1 CHECK (key_version >= 1),
  bootstrap_token_hash       text,
  bootstrap_token_expires_at timestamptz,
  user_id                    uuid REFERENCES users(id) ON DELETE SET NULL,
  status                     device_status NOT NULL DEFAULT 'inactive',
  last_seen                  timestamptz,
  created_at                 timestamptz NOT NULL DEFAULT now(),
  updated_at                 timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_devices_state ON devices (state);
CREATE INDEX idx_devices_status ON devices (status);
CREATE INDEX idx_devices_user_status ON devices (user_id, status);

-- Ephemeral Device Pairing Challenges (purged at purge_at)
CREATE TABLE device_pairings (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  legacy_mongo_id       text UNIQUE,
  challenge_id          text NOT NULL UNIQUE,
  device_id             text NOT NULL REFERENCES devices(device_id) ON DELETE CASCADE,
  user_id               uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  bootstrap_token_hash  text NOT NULL,
  nonce_hash            text NOT NULL,
  state                 pairing_state NOT NULL DEFAULT 'PENDING',
  attempts              integer NOT NULL DEFAULT 0 CHECK (attempts BETWEEN 0 AND 5),
  expires_at            timestamptz NOT NULL,
  purge_at              timestamptz NOT NULL,
  consumed_at           timestamptz,
  created_at            timestamptz NOT NULL DEFAULT now(),
  updated_at            timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_device_pairings_lookup ON device_pairings (device_id, user_id, state);
CREATE INDEX idx_device_pairings_purge_at ON device_pairings (purge_at);

-- Hardware Ed25519 Anti-Replay Nonces (purged at expires_at)
CREATE TABLE device_auth_nonces (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  device_id   text NOT NULL CHECK (device_id = upper(btrim(device_id))),
  nonce_hash  text NOT NULL UNIQUE,
  expires_at  timestamptz NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT uq_device_auth_nonces_device_nonce UNIQUE (device_id, nonce_hash)
);

CREATE INDEX idx_device_auth_nonces_expires_at ON device_auth_nonces (expires_at);

-- Ephemeral SMS OTP Verification (purged at expires_at)
CREATE TABLE phone_otps (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  phone_number  text NOT NULL UNIQUE,
  code_hash     text NOT NULL,
  expires_at    timestamptz NOT NULL,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_phone_otps_expires_at ON phone_otps (expires_at);
```

---

## 3. Emergency Coordination, Risk & Consent Sharing Tables

```sql
-- Ephemeral Emergency Sessions (48h TTL from creation)
CREATE TABLE emergency_sessions (
  id                      uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  legacy_mongo_id         text UNIQUE,
  session_id              uuid NOT NULL UNIQUE DEFAULT gen_random_uuid(),
  user_id                 uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  device_id               text NOT NULL REFERENCES devices(device_id) ON DELETE RESTRICT,
  trigger_type            emergency_trigger_type NOT NULL,
  status                  emergency_status NOT NULL DEFAULT 'active',
  latitude                double precision NOT NULL CHECK (latitude BETWEEN -90 AND 90),
  longitude               double precision NOT NULL CHECK (longitude BETWEEN -180 AND 180),
  accuracy                double precision,
  altitude                double precision,
  location_recorded_at    timestamptz NOT NULL DEFAULT now(),
  vitals_summary          jsonb DEFAULT '{}'::jsonb,
  encrypted_dossier       jsonb,
  historical_window_start timestamptz,
  resolved_at             timestamptz,
  resolved_by             uuid REFERENCES users(id) ON DELETE SET NULL,
  resolution_note         text,
  expires_at              timestamptz NOT NULL DEFAULT (now() + interval '48 hours'),
  created_at              timestamptz NOT NULL DEFAULT now(),
  updated_at              timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_emergency_sessions_status_created ON emergency_sessions (status, created_at DESC);
CREATE INDEX idx_emergency_sessions_user_status ON emergency_sessions (user_id, status);
CREATE INDEX idx_emergency_sessions_expires_at ON emergency_sessions (expires_at);

-- Normalized Responder Assignments (replaces embedded activeResponders array)
CREATE TABLE emergency_session_responders (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  emergency_session_id  uuid NOT NULL REFERENCES emergency_sessions(id) ON DELETE CASCADE,
  responder_id          uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  joined_at             timestamptz NOT NULL DEFAULT now(),
  access_expires_at     timestamptz NOT NULL,

  CONSTRAINT uq_session_responder UNIQUE (emergency_session_id, responder_id)
);

CREATE INDEX idx_session_responders_lookup
  ON emergency_session_responders (responder_id, emergency_session_id, access_expires_at);

-- Edge / Cloud Kinematic & Biometric Risk Assessments
CREATE TABLE risk_assessments (
  id                     uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  legacy_mongo_id        text UNIQUE,
  assessment_id          uuid NOT NULL UNIQUE DEFAULT gen_random_uuid(),
  device_id              text NOT NULL REFERENCES devices(device_id) ON DELETE CASCADE,
  user_id                uuid REFERENCES users(id) ON DELETE SET NULL,
  risk_level             risk_level NOT NULL DEFAULT 'normal',
  category               risk_category NOT NULL,
  confidence_score       double precision NOT NULL DEFAULT 0.5 CHECK (confidence_score BETWEEN 0.0 AND 1.0),
  is_emergency_confirmed boolean NOT NULL DEFAULT false,
  emergency_session_id   uuid REFERENCES emergency_sessions(session_id) ON DELETE SET NULL,
  sensor_snapshot        jsonb NOT NULL DEFAULT '{}'::jsonb,
  evaluated_at           timestamptz NOT NULL DEFAULT now(),
  created_at             timestamptz NOT NULL DEFAULT now(),
  updated_at             timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_risk_assessments_device_eval ON risk_assessments (device_id, evaluated_at DESC);
CREATE INDEX idx_risk_assessments_session ON risk_assessments (emergency_session_id);

-- Consent-Based Multi-Day History Pull Requests (24h TTL)
CREATE TABLE history_share_requests (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  legacy_mongo_id       text UNIQUE,
  request_id            uuid NOT NULL UNIQUE DEFAULT gen_random_uuid(),
  device_id             text NOT NULL REFERENCES devices(device_id) ON DELETE CASCADE,
  target_user_id        uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  requested_by_user_id  uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  requested_by_role     user_role NOT NULL,
  window_start          timestamptz NOT NULL,
  window_end            timestamptz NOT NULL,
  reason                text NOT NULL DEFAULT 'Multi-day incident and telemetry review'
                        CHECK (char_length(reason) <= 240),
  status                history_share_status NOT NULL DEFAULT 'pending',
  payload               jsonb NOT NULL DEFAULT '{"vitals":[],"environment":[],"locations":[]}'::jsonb,
  responded_at          timestamptz,
  expires_at            timestamptz NOT NULL DEFAULT (now() + interval '24 hours'),
  created_at            timestamptz NOT NULL DEFAULT now(),
  updated_at            timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT history_share_window_ck CHECK (
    window_start < window_end
    AND window_end - window_start <= interval '7 days'
  )
);

CREATE INDEX idx_history_share_target_pending
  ON history_share_requests (target_user_id, status, created_at DESC);
CREATE INDEX idx_history_share_requester
  ON history_share_requests (requested_by_user_id, created_at DESC);
CREATE INDEX idx_history_share_expires_at ON history_share_requests (expires_at);

-- Single-Use Ephemeral WebSocket Tickets (60s TTL)
CREATE TABLE websocket_tickets (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket      text NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(32), 'hex'),
  user_id     uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role        user_role NOT NULL,
  expires_at  timestamptz NOT NULL DEFAULT (now() + interval '60 seconds'),
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_websocket_tickets_expires_at ON websocket_tickets (expires_at);
```

---

## 4. Immutable Fail-Closed Audit Log & Bounded Telemetry Tables

```sql
-- Immutable Security Audit Log (Fail-Closed Enforcement)
CREATE TABLE audit_logs (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  legacy_mongo_id  text UNIQUE,
  audit_id         uuid NOT NULL UNIQUE DEFAULT gen_random_uuid(),
  actor_id         uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  actor_role       actor_role NOT NULL,
  action           audit_action NOT NULL,
  target_resource  text NOT NULL,
  ip_address       text NOT NULL DEFAULT '',
  user_agent       text NOT NULL DEFAULT '',
  metadata         jsonb NOT NULL DEFAULT '{}'::jsonb,
  timestamp        timestamptz NOT NULL DEFAULT now(),
  created_at       timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_audit_logs_target_ts ON audit_logs (target_resource, timestamp DESC);
CREATE INDEX idx_audit_logs_actor_ts ON audit_logs (actor_id, timestamp DESC);

-- Prevent mutation or deletion of immutable audit records
CREATE OR REPLACE FUNCTION prevent_audit_log_mutation()
RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'audit_logs is append-only; % is prohibited', TG_OP;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_audit_logs_immutable
  BEFORE UPDATE OR DELETE ON audit_logs
  FOR EACH ROW EXECUTE FUNCTION prevent_audit_log_mutation();

-- Fall Detection Events
CREATE TABLE fall_events (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  legacy_mongo_id     text UNIQUE,
  device_id           text NOT NULL REFERENCES devices(device_id) ON DELETE CASCADE,
  user_id             uuid REFERENCES users(id) ON DELETE SET NULL,
  accel_x             double precision,
  accel_y             double precision,
  accel_z             double precision,
  tilt_angle          double precision CHECK (tilt_angle >= 0),
  total_acceleration  double precision CHECK (total_acceleration >= 0),
  severity            fall_severity NOT NULL DEFAULT 'moderate',
  latitude            double precision CHECK (latitude BETWEEN -90 AND 90),
  longitude           double precision CHECK (longitude BETWEEN -180 AND 180),
  status              fall_status NOT NULL DEFAULT 'detected',
  timestamp           timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_fall_events_device_ts ON fall_events (device_id, timestamp DESC);
CREATE INDEX idx_fall_events_user_ts ON fall_events (user_id, timestamp DESC);

-- Bounded Incident Biometric Vitals
CREATE TABLE vitals_readings (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  legacy_mongo_id  text UNIQUE,
  device_id        text NOT NULL REFERENCES devices(device_id) ON DELETE CASCADE,
  user_id          uuid REFERENCES users(id) ON DELETE SET NULL,
  heart_rate       double precision NOT NULL,
  spo2             double precision NOT NULL,
  ir_samples       double precision[] NOT NULL DEFAULT '{}',
  timestamp        timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_vitals_readings_device_ts ON vitals_readings (device_id, timestamp DESC);
CREATE INDEX idx_vitals_readings_user_device_ts ON vitals_readings (user_id, device_id, timestamp DESC);

-- Bounded Incident Environment Telemetry
CREATE TABLE environment_readings (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  legacy_mongo_id  text UNIQUE,
  device_id        text NOT NULL REFERENCES devices(device_id) ON DELETE CASCADE,
  user_id          uuid REFERENCES users(id) ON DELETE SET NULL,
  temperature      double precision NOT NULL,
  humidity         double precision NOT NULL CHECK (humidity BETWEEN 0 AND 100),
  pressure         double precision NOT NULL CHECK (pressure BETWEEN 900 AND 1100),
  timestamp        timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_env_readings_device_ts ON environment_readings (device_id, timestamp DESC);
CREATE INDEX idx_env_readings_user_device_ts ON environment_readings (user_id, device_id, timestamp DESC);

-- Bounded Incident GNSS Breadcrumbs
CREATE TABLE location_readings (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  legacy_mongo_id  text UNIQUE,
  device_id        text NOT NULL REFERENCES devices(device_id) ON DELETE CASCADE,
  user_id          uuid REFERENCES users(id) ON DELETE SET NULL,
  latitude         double precision NOT NULL CHECK (latitude BETWEEN -90 AND 90),
  longitude        double precision NOT NULL CHECK (longitude BETWEEN -180 AND 180),
  altitude         double precision,
  satellites       integer CHECK (satellites >= 0),
  timestamp        timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_location_readings_device_ts ON location_readings (device_id, timestamp DESC);
CREATE INDEX idx_location_readings_user_device_ts ON location_readings (user_id, device_id, timestamp DESC);
```

---

## 5. Automated TTL Cleanup Parity (`pg_cron`)

PostgreSQL does not natively run background MongoDB TTL sweeps. Enable `pg_cron` in Supabase (`Database → Extensions`) to enforce **Invariant 5 (Ephemeral Retention)**:

```sql
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- High-frequency cleanup for 60s WebSocket tickets & Ed25519 replay nonces
SELECT cron.schedule(
  'purge-ephemeral-tokens',
  '* * * * *',
  $$
    DELETE FROM websocket_tickets WHERE expires_at <= now();
    DELETE FROM device_auth_nonces WHERE expires_at <= now();
    DELETE FROM phone_otps WHERE expires_at <= now();
  $$
);

-- Periodic cleanup for 24h-48h emergency, consent-share, and pairing records
SELECT cron.schedule(
  'purge-ephemeral-sessions',
  '*/15 * * * *',
  $$
    DELETE FROM emergency_sessions WHERE expires_at <= now();
    DELETE FROM history_share_requests WHERE expires_at <= now();
    DELETE FROM device_pairings WHERE purge_at <= now();
  $$
);
```
