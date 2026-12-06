# TrailGuard / SWAAS — Debugging & Troubleshooting Guide

**Key Security & Logging Files:** [deviceAuthMiddleware.js](../backend/middleware/deviceAuthMiddleware.js) · [socketManager.js](../backend/realtime/socketManager.js) · [logger.js](../backend/utils/logger.js) · [rateLimiter.js](../backend/middleware/rateLimiter.js)

---

## 1. Backend Health & Database Connectivity

- **`GET /readyz` returns `503 not_ready`:**
  - `mongoose.connection.readyState !== 1`. Check that MongoDB is running and `MONGODB_URI` in `backend/.env` is reachable.
- **Production boot error `CLIENT_URLS must be configured in production`:**
  - `NODE_ENV=production` requires a non-empty comma-separated `CLIENT_URLS` in env ([backend/app.js](../backend/app.js)).
- **CORS rejection (`CORS origin not allowed`):**
  - Ensure the frontend/mobile dev origin matches `CLIENT_URLS` (defaults to `http://localhost:5173`).

---

## 2. Device Authentication (`POST /api/device/readings`)

If `deviceAuthMiddleware` rejects requests with `401` or `500`:

| Error Message / Status | Root Cause | Fix |
| :--- | :--- | :--- |
| `401 Device authentication failed` | Missing or malformed `X-Device-ID`, `X-Device-Timestamp`, `X-Device-Nonce` (43-char base64url), or `X-Device-Signature` (86-char base64url). | Verify header formats and canonical signing string (`v1\nMETHOD\noriginalUrl\nDEVICE_ID\ntimestamp\nnonce\nsha256(rawBody)`). |
| `401 Device timestamp is outside the accepted window` | Clock drift exceeds **±5 minutes** (`300000` ms). | Sync system/MCU RTC via NTP before signing. |
| `401 Unknown, unpaired, or inactive device` | Device not provisioned, `state !== "PAIRED"`, or `status !== "active"`. | Run `pnpm run provision-device` and complete the BLE pairing challenge first. |
| `500 Device authentication is unavailable` | `req.rawBody` missing (middleware only captures raw bytes for `^/api/device/readings/?$`). | Ensure `Content-Type: application/json` and payload `<= 100kb`. |
| `410 ID-only device registration is disabled` | Calling legacy `POST /api/device/register` or `/api/devices/register`. | Migrate client to `/api/devices/pairing-challenges` flow. |

---

## 3. WebSocket `/live` Connection & Subscriptions

- **Upgrade fails with `HTTP/1.1 401 Unauthorized`:**
  1. Never pass `?ticket=` or `?token=` in the URL query string — `socketManager.js` explicitly rejects query credentials.
  2. Obtain a fresh ticket via `POST /api/emergency/ws-ticket` (TTL is **60 seconds**, single-use) and pass it via `Sec-WebSocket-Protocol`: `["trailguard", "ticket.<ticket>"]`.
  3. Reusing an already consumed ticket fails closed; re-acquire a new ticket on every reconnect.
- **`{ type: "error", error: "Unauthorized session subscription" }`:**
  - `citizen` can only subscribe to their own `sessionId`; `responder` must be in `session.activeResponders`; `subscribe_feed` is restricted to `responder`, `coordinator`, and `admin`.

---

## 4. Fail-Closed Audit & Rate Limit Responses

- **`500 AUDIT_FAILURE` on `/api/emergency/sessions/:sessionId/historical`:**
  - Writing to `AuditLog` failed before reading historical data. By design (Invariant 3), TrailGuard never falls back to returning un-audited health/location data. Inspect MongoDB write health/permissions.
- **`429 Too many ... requests`:**
  - Triggered by `authLimiter` (20/15m), `deviceLimiter` (100/15m), `telemetryLimiter` (120/1m), `queryLimiter` (120/1m), or `apiLimiter` (300/15m). Note: limiters auto-skip when `NODE_ENV=test`.

---

## 5. Reading Logs Safely (Redaction)

[backend/utils/logger.js](../backend/utils/logger.js) automatically masks sensitive keys and patterns as `[REDACTED]`, including:
- Credentials/auth: `password`, `token`, `refreshToken`, `jwt`, `secret`, `authorization`, `ticket`, `apiKey`, `nonce`, `signature`, `privateKey`
- Health/PII/location: `heartRate`, `spo2`, `latitude`, `longitude`, `lat`, `lng`, `lon`, `altitude`, `gps`, `coordinates`, `location`, `vitals`, `biometrics`, `phoneNumber`, `userId`, `deviceId`, `sessionId`
- Connection strings (`mongodb://...`, `redis://...`) and sensitive URL query params.

When debugging, correlate using route paths, status codes, error `code`, and timestamps rather than raw PII/telemetry values.

---

## 6. ESP32-S3 Firmware & BLE Issues

- **Firmware refuses to load/create identity on boot:** Secure Boot V2 or Release Flash Encryption is not enabled in eFuses (mandatory fail-closed check; see [hardware/firmware/README.md](../hardware/firmware/README.md)).
- **BLE challenge write truncated or rejected:** Ensure ATT MTU is negotiated (`>= 515` preferred) or long-write is used; challenge payloads are capped at 512 bytes.
- **BLE connection drops immediately after connect:** App must fetch a 15-minute telemetry receipt (`POST /api/devices/telemetry-receipts`) and write it to Authorization (`...0007`) within **10 seconds** of connecting.
