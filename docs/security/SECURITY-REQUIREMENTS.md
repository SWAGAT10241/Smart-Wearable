# TrailGuard / SWAAS — Security Requirements

**Applies To:** Hardware (`hardware/`), Mobile (`mobile/`), Backend & Polyglot Services (`backend/`, `services/`), Rescue Web (`frontend/`)  
**Authoritative Policies:** [AGENTS.md](../../AGENTS.md) · [SECURITY.md](../../SECURITY.md) · [Pre-Deployment Checklist](../../.agents/rules/pre-deployment-security.md)

---

## 1. Purpose & Compliance Scope

TrailGuard processes safety-critical emergency alerts, real-time GPS coordinates, and biometric telemetry (heart rate, SpO2, IMU fall kinematics). Security and privacy controls are treated as mandatory engineering invariants across every tier.

---

## 2. Authentication & Identity Requirements

| Requirement ID | Control Area | Standard | Enforcement Point |
| :--- | :--- | :--- | :--- |
| **SR-AUTH-01** | User API Auth | Bearer JWT verified on every protected endpoint; missing/invalid tokens fail closed with `401`. | [authMiddleware.js](../../backend/middleware/authMiddleware.js) |
| **SR-AUTH-02** | Device Identity | Hardware authenticates via pre-provisioned Ed25519 asymmetric signatures over canonical request metadata + SHA-256 raw body digest. | [deviceAuthMiddleware.js](../../backend/middleware/deviceAuthMiddleware.js) |
| **SR-AUTH-03** | Replay Defense | Device requests must carry a 43-char base64url `X-Device-Nonce` (stored in `DeviceAuthNonce` TTL index) and `X-Device-Timestamp` within **±5 minutes**. | [deviceAuthMiddleware.js](../../backend/middleware/deviceAuthMiddleware.js) |
| **SR-AUTH-04** | No ID-Only Claiming | Legacy ID-only registration (`POST /api/device/register`, `POST /api/devices/register`) is permanently blocked (`410 Gone`). Devices pair only via signed challenge + physical button window. | [deviceRegistrationController.js](../../backend/controllers/deviceRegistrationController.js) |
| **SR-AUTH-05** | WebSocket Auth | `/live` upgrades require a single-use 60s ticket in `Sec-WebSocket-Protocol` (`ticket.<id>`) or Bearer header. Credentials in URL query strings (`?token=`, `?ticket=`) are unconditionally rejected (`401`). | [socketManager.js](../../backend/realtime/socketManager.js) |

---

## 3. Authorization & Access Control (RBAC / BOLA)

- **SR-RBAC-01 (Role Matrix):** Four enforced roles (`citizen`, `responder`, `coordinator`, `admin`) defined in [permissions.js](../../backend/config/permissions.js) and gated via [authorizeRole.js](../../backend/middleware/authorizeRole.js).
- **SR-RBAC-02 (BOLA / Ownership):** Device endpoints must verify `Device.userId === req.userId` in the database; client-supplied `userId` or `deviceId` fields are never trusted as authorization proof.
- **SR-RBAC-03 (Responder Assignment Gate):** Only accounts with `responder`, `coordinator`, or `admin` roles may be assigned to or join emergency sessions (`POST /api/emergency/sessions/:sessionId/responders`).
- **SR-RBAC-04 (Scoped Realtime Fan-Out):**
  - Telemetry broadcasts go **only** to the authenticated device owner (`ws.userId === userId`).
  - Emergency session events go **only** to verified session subscribers (`citizen` owner, assigned `responder`, `coordinator`, `admin`).

---

## 4. Privacy, Retention & Auditability Requirements

- **SR-PRIV-01 (Local-First Target):** Continuous non-emergency health and location telemetry belongs in a local rolling 7-day encrypted SQLite store on the mobile device, not streamed to cloud databases. *(Currently in Phase 2 transition per [STRATEGIC_REPOSITORY_ROADMAP.md](../../STRATEGIC_REPOSITORY_ROADMAP.md).)*
- **SR-PRIV-02 (Emergency 6-Hour Bound):** Rescue historical replay (`GET /api/emergency/sessions/:sessionId/historical`) is bounded to the incident plus at most **6 hours** prior, capped at **100 readings per sensor type**.
- **SR-AUD-01 (Fail-Closed Audit Logging):** Every protected historical read must persist an immutable `AuditLog` record **before** querying telemetry collections. Any audit write failure must immediately abort with `500 AUDIT_FAILURE`.
- **SR-RET-01 (Ephemeral TTL Cleanup):**
  - `WebSocketTicket`: 60-second TTL (`expireAfterSeconds: 0`), atomically consumed via `findOneAndUpdate`.
  - `EmergencySession`: 48-hour `expiresAt` TTL.
  - `DeviceAuthNonce`: ±5-minute replay window TTL.
- **SR-LOG-01 (Redacted Logging):** [logger.js](../../backend/utils/logger.js) must strip/redact passwords, JWTs, tickets, nonces, signatures, private keys, GPS coordinates, vitals, phone numbers, and DB connection passwords before output.

---

## 5. Transport, Input & Infrastructure Requirements

- **SR-NET-01 (Headers & CORS):** Backend enforces `helmet`, disables `x-powered-by`, and restricts CORS origins to explicit `CLIENT_URLS` in production ([backend/app.js](../../backend/app.js)). Frontend hosting enforces CSP, HSTS, `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, and `Permissions-Policy` ([vercel.json](../../vercel.json)).
- **SR-INP-01 (Injection & Payload Limits):** JSON bodies are capped at `100kb`; `injectionGuard.js` blocks NoSQL `$` operators (`$where`, `$regex`, `$ne`, etc.), `__proto__`/`constructor`/`prototype` pollution, and nesting depth > 10.
- **SR-RATE-01 (Rate Limiting):** Tiered limits active in non-test environments (`authLimiter` 20/15m, `telemetryLimiter` 120/1m, `deviceLimiter` 100/15m, `queryLimiter` 120/1m, `adminLimiter` 50/15m, `apiLimiter` 300/15m).
- **SR-HW-01 (Firmware Hardware Lock):** ESP32-S3 production firmware refuses to create/load device identity unless Secure Boot V2 and Release-mode Flash Encryption are enabled ([hardware/firmware/README.md](../../hardware/firmware/README.md)).
