# SWAAS / TrailGuard — PostgreSQL / Supabase Row-Level Security (RLS) Policies

This document defines the defense-in-depth Row-Level Security (RLS), column-level privilege revocation, and fail-closed audit RPC patterns for the PostgreSQL 15+ / Supabase schema in [schema.md](./schema.md).

**Design Principle (`AGENTS.md` Invariant Enforcement):** Client-side checks are never an authorization control. Every table enables RLS (`default-deny` for `anon` and `authenticated`), sensitive credential/key columns are revoked at the PostgreSQL privilege layer, and responder access to historical incident telemetry is strictly mediated by fail-closed `audit_logs` enforcement.

---

## 1. Enable RLS & Column-Level Secret Isolation

Enable Row-Level Security on all 15 tables immediately after schema creation:

```sql
ALTER TABLE users                         ENABLE ROW LEVEL SECURITY;
ALTER TABLE devices                       ENABLE ROW LEVEL SECURITY;
ALTER TABLE device_pairings               ENABLE ROW LEVEL SECURITY;
ALTER TABLE device_auth_nonces            ENABLE ROW LEVEL SECURITY;
ALTER TABLE phone_otps                    ENABLE ROW LEVEL SECURITY;
ALTER TABLE emergency_sessions            ENABLE ROW LEVEL SECURITY;
ALTER TABLE emergency_session_responders  ENABLE ROW LEVEL SECURITY;
ALTER TABLE risk_assessments              ENABLE ROW LEVEL SECURITY;
ALTER TABLE history_share_requests        ENABLE ROW LEVEL SECURITY;
ALTER TABLE websocket_tickets             ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs                    ENABLE ROW LEVEL SECURITY;
ALTER TABLE fall_events                   ENABLE ROW LEVEL SECURITY;
ALTER TABLE vitals_readings               ENABLE ROW LEVEL SECURITY;
ALTER TABLE environment_readings          ENABLE ROW LEVEL SECURITY;
ALTER TABLE location_readings             ENABLE ROW LEVEL SECURITY;
```

> **Supabase Role Model:** `anon` and `authenticated` strictly obey every RLS policy below. The backend Express service connects using `service_role` (which holds `BYPASSRLS`) only after verifying Express JWTs, Ed25519 device signatures, rate limits, and writing fail-closed `audit_logs` records.

### Column-Level Security (Replacing Mongoose `select: false` & Anti-Escalation)

```sql
-- Prevent client roles from ever reading credential hashes, Ed25519 keys, or dossiers
REVOKE SELECT (password_hash) ON users FROM anon, authenticated;
REVOKE UPDATE (role, google_id, auth_provider) ON users FROM anon, authenticated;

REVOKE SELECT (public_key, bootstrap_token_hash, bootstrap_token_expires_at)
  ON devices FROM anon, authenticated;

REVOKE SELECT (bootstrap_token_hash, nonce_hash)
  ON device_pairings FROM anon, authenticated;

REVOKE SELECT (encrypted_dossier)
  ON emergency_sessions FROM anon, authenticated;
```

---

## 2. Security Helper Functions (`SECURITY DEFINER`)

Use `SECURITY DEFINER` helpers with locked `search_path` to evaluate authenticated identity, look up authoritative database roles (preventing stale/tampered JWT role claims), and prevent infinite RLS recursion between `emergency_sessions` and `emergency_session_responders`:

```sql
-- Resolve authenticated user UUID from Supabase auth.uid() or Express JWT sub claim
CREATE OR REPLACE FUNCTION public.app_user_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT COALESCE(
    auth.uid(),
    NULLIF(current_setting('request.jwt.claims', true)::jsonb ->> 'sub', '')::uuid
  );
$$;

-- Resolve authoritative role from users table (never trust client-mutable metadata)
CREATE OR REPLACE FUNCTION public.app_user_role()
RETURNS user_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT u.role
  FROM public.users u
  WHERE u.id = public.app_user_id();
$$;

-- Check active, non-expired responder assignment without triggering circular RLS
CREATE OR REPLACE FUNCTION public.is_assigned_responder(target_session_pk uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.emergency_session_responders esr
    JOIN public.emergency_sessions es ON es.id = esr.emergency_session_id
    WHERE esr.emergency_session_id = target_session_pk
      AND esr.responder_id = public.app_user_id()
      AND esr.access_expires_at > now()
      AND es.expires_at > now()
  );
$$;

-- Enforce Invariant 2: strictly bounded incident + 6-hour historical window check
CREATE OR REPLACE FUNCTION public.has_active_incident_access(
  target_device_id text,
  reading_ts timestamptz
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.emergency_sessions es
    WHERE es.device_id = target_device_id
      AND es.status IN ('active', 'escalated')
      AND es.expires_at > now()
      AND reading_ts >= COALESCE(
        es.historical_window_start,
        es.created_at - interval '6 hours'
      )
      AND (
        public.app_user_role() IN ('coordinator', 'admin')
        OR public.is_assigned_responder(es.id)
      )
  );
$$;
```

---

## 3. Policies by Table (Aligned with `AGENTS.md` RBAC Matrix)

### A. `users`

```sql
CREATE POLICY users_select_self_or_staff
  ON users FOR SELECT TO authenticated
  USING (
    id = public.app_user_id()
    OR public.app_user_role() IN ('coordinator', 'admin')
  );

CREATE POLICY users_update_self_safe
  ON users FOR UPDATE TO authenticated
  USING (
    id = public.app_user_id()
    OR public.app_user_role() = 'admin'
  )
  WITH CHECK (
    public.app_user_role() = 'admin'
    OR (
      id = public.app_user_id()
      AND role = (SELECT u.role FROM public.users u WHERE u.id = public.app_user_id())
    )
  );
```

### B. `devices`

Device claiming and cryptographic provisioning (`UNREGISTERED → PROVISIONED → PAIRED`) must execute exclusively through the Express backend after verifying Ed25519 keys and pairing receipts (`service_role`):

```sql
CREATE POLICY devices_select_scoped
  ON devices FOR SELECT TO authenticated
  USING (
    user_id = public.app_user_id()
    OR public.app_user_role() IN ('coordinator', 'admin')
    OR EXISTS (
      SELECT 1
      FROM public.emergency_sessions es
      WHERE es.device_id = devices.device_id
        AND es.expires_at > now()
        AND public.is_assigned_responder(es.id)
    )
  );
```

### C. Service-Only Ephemeral & Cryptographic Tables (`default-deny` for Clients)

The following tables hold cryptographic pairing nonces, anti-replay nonces, SMS OTP hashes, and single-use 60-second WebSocket authentication tickets. **Do not create any `SELECT`, `INSERT`, `UPDATE`, or `DELETE` policies for `anon` or `authenticated`:**

- `device_pairings`
- `device_auth_nonces`
- `phone_otps`
- `websocket_tickets`

Because RLS is enabled with zero client policies, all direct PostgREST / client queries return zero rows and deny all writes; only backend `service_role` endpoints (`POST /api/emergency/ws-ticket`, pairing routes, and Ed25519 middleware) access them.

### D. `emergency_sessions`

Matches `AGENTS.md` Section 5:
- `citizen`: creates for own paired devices; views/updates/cancels/resolves own sessions.
- `responder`: views assigned active sessions; escalates/resolves assigned sessions (cannot cancel).
- `coordinator` / `admin`: views and manages all non-expired sessions (`admin` can also create).

```sql
CREATE POLICY emergency_sessions_select_scoped
  ON emergency_sessions FOR SELECT TO authenticated
  USING (
    expires_at > now()
    AND (
      user_id = public.app_user_id()
      OR public.app_user_role() IN ('coordinator', 'admin')
      OR public.is_assigned_responder(id)
    )
  );

CREATE POLICY emergency_sessions_insert_citizen_or_admin
  ON emergency_sessions FOR INSERT TO authenticated
  WITH CHECK (
    public.app_user_role() = 'admin'
    OR (
      public.app_user_role() = 'citizen'
      AND user_id = public.app_user_id()
      AND EXISTS (
        SELECT 1
        FROM public.devices d
        WHERE d.device_id = emergency_sessions.device_id
          AND d.user_id = public.app_user_id()
          AND d.state = 'PAIRED'
      )
    )
  );

CREATE POLICY emergency_sessions_update_owner
  ON emergency_sessions FOR UPDATE TO authenticated
  USING (
    expires_at > now()
    AND user_id = public.app_user_id()
    AND public.app_user_role() = 'citizen'
  )
  WITH CHECK (
    user_id = public.app_user_id()
    AND status IN ('active', 'cancelled', 'resolved')
  );

CREATE POLICY emergency_sessions_update_responder
  ON emergency_sessions FOR UPDATE TO authenticated
  USING (
    expires_at > now()
    AND public.app_user_role() = 'responder'
    AND public.is_assigned_responder(id)
  )
  WITH CHECK (
    status IN ('active', 'escalated', 'resolved')
  );

CREATE POLICY emergency_sessions_update_command
  ON emergency_sessions FOR UPDATE TO authenticated
  USING (
    expires_at > now()
    AND public.app_user_role() IN ('coordinator', 'admin')
  )
  WITH CHECK (
    public.app_user_role() IN ('coordinator', 'admin')
  );
```

### E. `emergency_session_responders`

- `responder`: may self-join active/escalated non-expired sessions (`responder_id = app_user_id()`).
- `coordinator` / `admin`: may assign or remove responders (target user must hold `responder`, `coordinator`, or `admin` role).
- `citizen`: read-only for own sessions; cannot modify responder roster.

```sql
CREATE POLICY session_responders_select_scoped
  ON emergency_session_responders FOR SELECT TO authenticated
  USING (
    responder_id = public.app_user_id()
    OR public.app_user_role() IN ('coordinator', 'admin')
    OR EXISTS (
      SELECT 1
      FROM public.emergency_sessions es
      WHERE es.id = emergency_session_id
        AND es.user_id = public.app_user_id()
        AND es.expires_at > now()
    )
  );

CREATE POLICY session_responders_insert_self_or_command
  ON emergency_session_responders FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.emergency_sessions es
      WHERE es.id = emergency_session_id
        AND es.status IN ('active', 'escalated')
        AND es.expires_at > now()
    )
    AND (
      (
        public.app_user_role() = 'responder'
        AND responder_id = public.app_user_id()
      )
      OR (
        public.app_user_role() IN ('coordinator', 'admin')
        AND EXISTS (
          SELECT 1
          FROM public.users u
          WHERE u.id = responder_id
            AND u.role IN ('responder', 'coordinator', 'admin')
        )
      )
    )
  );

CREATE POLICY session_responders_manage_command
  ON emergency_session_responders FOR DELETE TO authenticated
  USING (public.app_user_role() IN ('coordinator', 'admin'));
```

### F. `risk_assessments`

```sql
CREATE POLICY risk_assessments_select_scoped
  ON risk_assessments FOR SELECT TO authenticated
  USING (
    user_id = public.app_user_id()
    OR public.app_user_role() IN ('coordinator', 'admin')
    OR (
      emergency_session_id IS NOT NULL
      AND EXISTS (
        SELECT 1
        FROM public.emergency_sessions es
        WHERE es.session_id = risk_assessments.emergency_session_id
          AND public.is_assigned_responder(es.id)
      )
    )
  );
```

### G. `history_share_requests`

```sql
CREATE POLICY history_share_select_scoped
  ON history_share_requests FOR SELECT TO authenticated
  USING (
    expires_at > now()
    AND (
      target_user_id = public.app_user_id()
      OR requested_by_user_id = public.app_user_id()
      OR public.app_user_role() = 'admin'
    )
  );

CREATE POLICY history_share_insert_scoped
  ON history_share_requests FOR INSERT TO authenticated
  WITH CHECK (
    requested_by_user_id = public.app_user_id()
    AND requested_by_role = public.app_user_role()
    AND (
      (
        public.app_user_role() = 'citizen'
        AND target_user_id = public.app_user_id()
        AND EXISTS (
          SELECT 1
          FROM public.devices d
          WHERE d.device_id = history_share_requests.device_id
            AND d.user_id = public.app_user_id()
        )
      )
      OR public.app_user_role() IN ('responder', 'coordinator', 'admin')
    )
  );

CREATE POLICY history_share_update_target_or_admin
  ON history_share_requests FOR UPDATE TO authenticated
  USING (
    expires_at > now()
    AND (
      target_user_id = public.app_user_id()
      OR public.app_user_role() = 'admin'
    )
  )
  WITH CHECK (
    target_user_id = public.app_user_id()
    OR public.app_user_role() = 'admin'
  );
```

### H. `audit_logs`

`audit_logs` is readable exclusively by `coordinator` and `admin` (`emergency:audit:read`). Mutations (`UPDATE`, `DELETE`) are doubly blocked by missing RLS policies and the `trg_audit_logs_immutable` trigger:

```sql
CREATE POLICY audit_logs_select_command
  ON audit_logs FOR SELECT TO authenticated
  USING (public.app_user_role() IN ('coordinator', 'admin'));
```

### I. Bounded Incident Telemetry (`fall_events`, `vitals_readings`, `environment_readings`, `location_readings`)

To enforce **Invariant 3 (Fail-Closed Audit Logging)**—which requires an immutable `audit_logs` entry **before** rescue staff read protected historical vitals or GPS coordinates—**direct PostgREST `SELECT` policies on telemetry tables are scoped strictly to the owning citizen (`user_id = app_user_id()`)** for `fall_events`, `vitals_readings`, `environment_readings`, and `location_readings`. Responders, coordinators, and admins **must** retrieve incident historical telemetry through the Express backend or the fail-closed audited RPC in Section 4 (`LIMIT 100` + 6h bound).

```sql
CREATE POLICY fall_events_select_owner
  ON fall_events FOR SELECT TO authenticated
  USING (user_id = public.app_user_id());

CREATE POLICY vitals_readings_select_owner
  ON vitals_readings FOR SELECT TO authenticated
  USING (user_id = public.app_user_id());

CREATE POLICY environment_readings_select_owner
  ON environment_readings FOR SELECT TO authenticated
  USING (user_id = public.app_user_id());

CREATE POLICY location_readings_select_owner
  ON location_readings FOR SELECT TO authenticated
  USING (user_id = public.app_user_id());
```

---

## 4. Fail-Closed Audited Historical Access RPC (Invariant 2 + Invariant 3)

If Supabase client RPC access is used alongside or behind `GET /api/emergency/sessions/:sessionId/historical`, wrap the audit write and bounded read inside one `SECURITY DEFINER` transaction. If the `audit_logs` write fails, the transaction rolls back and raises `AUDIT_FAILURE`:

```sql
CREATE OR REPLACE FUNCTION public.fetch_audited_incident_historical(
  target_session_uuid uuid,
  client_ip text DEFAULT '',
  client_ua text DEFAULT ''
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_actor_id   uuid := public.app_user_id();
  v_actor_role user_role := public.app_user_role();
  v_session    public.emergency_sessions%ROWTYPE;
  v_window     timestamptz;
BEGIN
  IF v_actor_id IS NULL OR v_actor_role NOT IN ('responder', 'coordinator', 'admin') THEN
    RAISE EXCEPTION 'FORBIDDEN: rescue role required' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_session
  FROM public.emergency_sessions
  WHERE session_id = target_session_uuid
    AND expires_at > now();

  IF NOT FOUND THEN
    RAISE EXCEPTION 'NOT_FOUND: emergency session not found or expired' USING ERRCODE = 'P0002';
  END IF;

  IF v_actor_role = 'responder' AND NOT public.is_assigned_responder(v_session.id) THEN
    RAISE EXCEPTION 'FORBIDDEN: responder not assigned to session' USING ERRCODE = '42501';
  END IF;

  -- Fail-Closed Audit Write BEFORE reading any telemetry
  INSERT INTO public.audit_logs (
    actor_id, actor_role, action, target_resource, ip_address, user_agent, metadata
  ) VALUES (
    v_actor_id,
    v_actor_role::text::actor_role,
    'HISTORICAL_VITALS_REQUESTED',
    format('emergency_session:%s', target_session_uuid),
    COALESCE(client_ip, ''),
    COALESCE(client_ua, ''),
    jsonb_build_object('deviceId', v_session.device_id)
  );

  -- Strict 6-hour bounded window (Invariant 2)
  v_window := GREATEST(
    COALESCE(v_session.historical_window_start, v_session.created_at - interval '6 hours'),
    v_session.created_at - interval '6 hours'
  );

  RETURN jsonb_build_object(
    'sessionId', v_session.session_id,
    'windowStart', v_window,
    'vitals', COALESCE((
      SELECT jsonb_agg(row_to_json(v)) FROM (
        SELECT heart_rate, spo2, ir_samples, timestamp
        FROM public.vitals_readings
        WHERE device_id = v_session.device_id AND timestamp >= v_window
        ORDER BY timestamp DESC
        LIMIT 100
      ) v
    ), '[]'::jsonb),
    'locations', COALESCE((
      SELECT jsonb_agg(row_to_json(l)) FROM (
        SELECT latitude, longitude, altitude, satellites, timestamp
        FROM public.location_readings
        WHERE device_id = v_session.device_id AND timestamp >= v_window
        ORDER BY timestamp DESC
        LIMIT 100
      ) l
    ), '[]'::jsonb),
    'environment', COALESCE((
      SELECT jsonb_agg(row_to_json(e)) FROM (
        SELECT temperature, humidity, pressure, timestamp
        FROM public.environment_readings
        WHERE device_id = v_session.device_id AND timestamp >= v_window
        ORDER BY timestamp DESC
        LIMIT 100
      ) e
    ), '[]'::jsonb),
    'falls', COALESCE((
      SELECT jsonb_agg(row_to_json(f)) FROM (
        SELECT severity, status, tilt_angle, total_acceleration, latitude, longitude, timestamp
        FROM public.fall_events
        WHERE device_id = v_session.device_id AND timestamp >= v_window
        ORDER BY timestamp DESC
        LIMIT 100
      ) f
    ), '[]'::jsonb)
  );
EXCEPTION
  WHEN OTHERS THEN
    IF SQLSTATE IN ('42501', 'P0002') THEN
      RAISE;
    END IF;
    RAISE EXCEPTION 'AUDIT_FAILURE: unable to record mandatory security audit log'
      USING ERRCODE = 'P0001';
END;
$$;
```

---

## 5. Verification Queries

Run these SQL checks in Supabase SQL Editor or CI test harness after applying RLS:

```sql
-- 1. Confirm RLS is enabled on all 15 public tables
SELECT tablename, rowsecurity
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY tablename;

-- 2. Confirm sensitive column privileges are revoked from anon & authenticated
SELECT table_name, column_name, grantee, privilege_type
FROM information_schema.column_privileges
WHERE table_schema = 'public'
  AND grantee IN ('anon', 'authenticated')
  AND column_name IN ('password_hash', 'public_key', 'bootstrap_token_hash', 'encrypted_dossier');

-- 3. Test fail-closed audit immutability (expected: ERROR audit_logs is append-only)
-- UPDATE audit_logs SET target_resource = 'tampered' WHERE id = '...';
```
