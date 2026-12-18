# TrailGuard / SWAAS — API & WebSocket Reference

**Base URL (local):** `http://localhost:3000`  
**API Prefix:** `/api`  
**WebSocket Endpoint:** `ws://localhost:3000/live` (or `wss://<host>/live`)  
**Interactive OpenAPI Spec:** Defined in [backend/config/swagger.js](../backend/config/swagger.js)

---

## 1. Authentication & Security Headers

### User JWT Authentication
Protected user endpoints use `authMiddleware` (`protect`):
```http
Authorization: Bearer <jwt_token>
```

### Physical Device / Gateway Authentication (Ed25519)
`POST /api/device/readings` requires `deviceAuthMiddleware` with the raw request body (`limit: 100kb`) and these four headers:

| Header | Format | Constraint |
| :--- | :--- | :--- |
| `X-Device-ID` | `TRAILGUARD-DEMO-XXX` or uppercase UUIDv4 | Must exist in `Device` with `state: "PAIRED"` and `status: "active"` |
| `X-Device-Timestamp` | Epoch milliseconds (integer string) | Within **±5 minutes** (`300000` ms) of server time |
| `X-Device-Nonce` | 43-char base64url string (`[A-Za-z0-9_-]{43}`) | Single-use; stored in `DeviceAuthNonce` TTL collection |
| `X-Device-Signature` | 86-char base64url Ed25519 signature (64 bytes decoded) | Verified against `Device.publicKey` |

Canonical string signed by device:
```text
v1\n<METHOD>\n<originalUrl>\n<DEVICE_ID>\n<timestamp>\n<nonce>\n<sha256_hex(rawBody)>
```

---

## 2. Error Format & Rate Limits

### Standard Error Response (`errorHandler.js`)
Every response carries an `X-Request-ID` header for structured log correlation; unexpected `5xx` errors mask internal details while returning a safe `requestId` for diagnostics:
```json
{
  "error": "Human-readable error message",
  "code": "ERROR_CODE",
  "requestId": "req_..."
}
```
Common codes include `AUDIT_FAILURE` (500), `INVALID_PAYLOAD` (400), and `INTERNAL_ERROR` (500).

### Rate Limiters (`backend/middleware/rateLimiter.js`)
*Rate limiting is automatically skipped when `NODE_ENV=test`.*

| Limiter | Scope | Limit |
| :--- | :--- | :--- |
| `apiLimiter` | All `/api/*` (excludes `POST /api/device/readings`) | 300 req / 15 min |
| `authLimiter` | `/api/auth/login`, `/api/auth/register` | 20 req / 15 min |
| `deviceLimiter` | `/api/devices/*`, `/api/device/:deviceId*` | 100 req / 15 min |
| `telemetryLimiter` | `POST /api/device/readings` | 120 req / 1 min (2 Hz) |
| `queryLimiter` | `/api/vitals/*`, `/api/falls/*`, `/api/environment/*`, `/api/location/*`, `/api/history-requests/*` | 120 req / 1 min |
| `adminLimiter` | Privileged admin operations | 50 req / 15 min |

---

## 3. System Health Endpoints

| Method | Path | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | Public | Basic service status (`{ status: "TrailGuard backend running" }`) |
| `GET` | `/api/health` | Public | Status + process `uptime` |
| `GET` | `/livez` | Public | Liveness probe (`200 { status: "live" }`) |
| `GET` | `/readyz` | Public | Readiness probe (`200` if MongoDB connected, else `503`) |

---

## 4. Auth Endpoints (`/api/auth`)

| Method | Path | Auth | Limiter | Description |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | `authLimiter` | Register local user account (`201`) |
| `POST` | `/api/auth/login` | Public | `authLimiter` | Login with credentials, returns JWT |
| `GET` | `/api/auth/google/config` | Public | `apiLimiter` | Return Google Identity Services One Tap client config |
| `POST` | `/api/auth/google/one-tap` | Public | `authLimiter` | Verify Google One Tap RS256 ID token & return JWT |
| `GET` | `/api/auth/google` | Public | `apiLimiter` | Initiate Google OAuth 2.0 (`profile`, `email`) |
| `GET` | `/api/auth/google/callback` | OAuth | `apiLimiter` | OAuth callback; redirects to `/oauth-success?token=...` |
| `PATCH` | `/api/auth/complete-profile` | JWT | `apiLimiter` | Complete onboarding profile details |
| `GET` | `/api/auth/me` | JWT | `apiLimiter` | Return authenticated user profile |

---

## 5. Device Provisioning, Pairing & Telemetry (`/api/devices`, `/api/device`)

### Secure Pairing & Management (`/api/devices`)
| Method | Path | Auth | Limiter | Description |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/devices/pairing-challenges` | JWT | `deviceLimiter` | Start pairing challenge (`{ deviceId, bootstrapToken }`) (`201`) |
| `POST` | `/api/devices/pairing-challenges/:challengeId/complete` | JWT | `deviceLimiter` | Verify signed challenge (`{ nonce, signature }`) & bind owner |
| `POST` | `/api/devices/telemetry-receipts` | JWT | `deviceLimiter` | Issue 15-min BLE telemetry authorization receipt (`{ deviceId, challengeId, nonce }`) |
| `POST` | `/api/devices/register` | JWT | `apiLimiter` | **Disabled (`410 Gone`)** — legacy ID-only registration blocked |
| `GET` | `/api/devices` | JWT | `deviceLimiter` | List devices owned by authenticated user |
| `PATCH` | `/api/devices/:deviceId` | JWT | `deviceLimiter` | Rename owned device (`{ deviceName }`) |
| `PATCH` | `/api/devices/:deviceId/status` | JWT | `deviceLimiter` | Update device status (`{ status }`) |
| `DELETE` | `/api/devices/:deviceId` | JWT | `deviceLimiter` | Unpair owned device |

### Device Ingestion & Single-Device Routes (`/api/device`)
| Method | Path | Auth | Limiter | Description |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/device/register` | JWT | `apiLimiter` | **Disabled (`410 Gone`)** |
| `POST` | `/api/device/readings` | Ed25519 (`deviceAuth`) | `telemetryLimiter` | Ingest device telemetry & broadcast to owner (`201`) |
| `GET` | `/api/device/:deviceId` | JWT | `deviceLimiter` | Fetch details for owned device |
| `PATCH` | `/api/device/:deviceId/name` | JWT | `deviceLimiter` | Rename owned device |

---

## 6. Emergency Sessions & Rescue Coordination (`/api/emergency`)

| Method | Path | Auth / Role | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/emergency/ws-ticket` | JWT (all roles) | Issue single-use 60s WebSocket ticket (`201`) |
| `POST` | `/api/emergency/ws-ticket/verify` | Internal (Go gateway) | Atomically consume `{ ticket }` and return `{ userId, role }` |
| `POST` | `/api/emergency/sessions` | JWT (Citizen owner / Admin) | Create emergency session (`201`) |
| `GET` | `/api/emergency/sessions/dossier-key` | JWT | Retrieve server RSA public key for pre-incident dossier encryption |
| `GET` | `/api/emergency/sessions/active` | JWT (scoped by role) | List active sessions (`own` / `assigned` / `all`) |
| `GET` | `/api/emergency/sessions/:sessionId` | JWT (Owner / Assigned / Coordinator / Admin) | Fetch session details (audited) |
| `PATCH` | `/api/emergency/sessions/:sessionId/status` | JWT (role-scoped) | Cancel, escalate, or resolve session |
| `POST` | `/api/emergency/sessions/:sessionId/location` | JWT (Owner / Admin) | Push live GPS location during active emergency |
| `POST` | `/api/emergency/sessions/:sessionId/risk` | JWT | Record updated risk assessment (`201`) |
| `POST` | `/api/emergency/sessions/:sessionId/responders` | JWT (Responder / Coordinator / Admin) | Self-join or assign responder |
| `GET` | `/api/emergency/sessions/:sessionId/historical` | JWT (Assigned / Coordinator / Admin) | Bounded **6h** replay (max 100/sensor); **fail-closed `AuditLog`** |
| `GET` | `/api/emergency/sessions/:sessionId/audit` | JWT (Coordinator / Admin) | Read immutable session audit trail |

---

## 7. Telemetry Queries & Consent History Requests

### Dashboard Telemetry (`/api/vitals`, `/api/falls`, `/api/environment`, `/api/location`)
All require `JWT` + `queryLimiter`:
- **Vitals:** `GET /api/vitals/latest`, `GET /api/vitals/history`, `GET /api/vitals/stats`
- **Falls:** `GET /api/falls`, `GET /api/falls/latest`, `PATCH /api/falls/:id`
- **Environment:** `GET /api/environment/latest`, `GET /api/environment/history`, `GET /api/environment/stats`
- **Location:** `GET /api/location/latest`, `GET /api/location/history`

### Consent-Based Multi-Day History Requests (`/api/history-requests`)
All require `JWT` + `queryLimiter`:
- `POST /api/history-requests` — Request bounded multi-day telemetry slice from device owner (`201`)
- `GET /api/history-requests/pending` — List incoming pending requests for device owner
- `GET /api/history-requests/outgoing` — List outgoing requests (`?deviceId=...`)
- `POST /api/history-requests/:requestId/respond` — Approve (+ upload slice) or reject request
- `GET /api/history-requests/:requestId` — Retrieve fulfilled telemetry snapshot (audited)

---

## 8. WebSocket Protocol (`/live`)

Implemented in [backend/realtime/socketManager.js](../backend/realtime/socketManager.js), with optional cross-instance Redis RESP2 Pub/Sub synchronization via [backend/realtime/redisPubSub.js](../backend/realtime/redisPubSub.js) when `REDIS_HOST` is configured.

### Connection Handshake
1. Obtain a single-use ticket: `POST /api/emergency/ws-ticket` -> `{ ticket, expiresAt }`.
2. Connect using the `Sec-WebSocket-Protocol` subprotocol header:
   ```js
   const ws = new WebSocket("ws://localhost:3000/live", ["trailguard", `ticket.${ticket}`]);
   ```
   *(Server-to-server clients may also use `Authorization: Bearer <jwt>`. Query params `?ticket=` or `?token=` are strictly rejected with `401 Unauthorized`.)*

### Client -> Server Messages (JSON)
- Subscribe to a specific emergency session:
  ```json
  { "action": "subscribe", "sessionId": "<uuid>" }
  ```
- Unsubscribe from a session:
  ```json
  { "action": "unsubscribe", "sessionId": "<uuid>" }
  ```
- Subscribe to global rescue emergency feed (`admin`, `coordinator`, `responder` only):
  ```json
  { "action": "subscribe_feed" }
  ```

### Server -> Client Messages
- Subscription acks: `{ "type": "subscribed", "sessionId": "..." }`, `{ "type": "unsubscribed", "sessionId": "..." }`, `{ "type": "subscribed_feed" }`
- Auth errors: `{ "type": "error", "error": "Unauthorized session subscription" }`
- Scoped telemetry (owner only): `{ "type": "<eventType>", "deviceId": "...", "data": { ... } }`
- Scoped emergency events (session subscribers & feed listeners): `{ "type": "<eventType>", "sessionId": "...", "data": { ... } }`
