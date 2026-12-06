# TrailGuard / SWAAS — Security Architecture

**Related Docs:** [ARCHITECTURE.md](../../ARCHITECTURE.md) · [Day 6 Architecture](../architecture/day-6-privacy-security-authorization.md) · [THREAT-MODEL.md](THREAT-MODEL.md)

---

## 1. Layered Defense-in-Depth Overview

```text
Incoming HTTP / WS Request
  ├── 1. Network & Ingress (Nginx / Vercel CSP + HSTS / Helmet / CORS allowlist)
  ├── 2. Rate Limiting (rateLimiter.js: apiLimiter, authLimiter, deviceLimiter, telemetryLimiter, queryLimiter)
  ├── 3. Input Hygiene (100kb JSON cap + rawBody capture for /api/device/readings + injectionGuard.js)
  ├── 4. Identity Verification
  │      ├── User Routes: authMiddleware.js (Bearer JWT -> req.userId, req.user)
  │      ├── Device Ingest: deviceAuthMiddleware.js (Ed25519 + SHA-256 rawBody + ±5m skew + DeviceAuthNonce)
  │      └── WebSocket /live: socketManager.js (Sec-WebSocket-Protocol: ticket.<id>, 60s single-use)
  ├── 5. Authorization (authorizeRole.js + permissions.js + service-level ownership/assignment checks)
  ├── 6. Fail-Closed Audit (AuditLog write BEFORE health/location query -> 500 AUDIT_FAILURE on error)
  └── 7. Sanitized Output & Logging (errorHandler.js + logger.js [REDACTED] filter)
```

---

## 2. Cryptographic Device Lifecycle

1. **Hardware Boot & Key Generation (`hardware/firmware/main/main.c`):**
   - Verifies Secure Boot V2 and Release Flash Encryption are enabled before loading/generating identity.
   - Generates a random UUIDv4 `deviceId` and Ed25519 keypair stored in encrypted `nvs`. Private key never leaves the MCU.
2. **Operator Provisioning (`backend/scripts/provision-device.js`):**
   - Trusted operator registers the device's `publicKeyPem` and obtains a one-time bootstrap token (QR).
3. **Physical-Window BLE Pairing (`deviceRegistrationController.js`):**
   - User presses hardware button -> 60s advertising window opens.
   - App scans QR -> calls `POST /api/devices/pairing-challenges`.
   - Firmware signs challenge on `...0003` -> app calls `POST /api/devices/pairing-challenges/:challengeId/complete`.
   - Backend verifies Ed25519 proof, binds `Device.userId`, and issues a signed owner receipt written to `...0007`.
4. **Per-Connection BLE Telemetry Lease:**
   - Every BLE connection generates a fresh nonce/challenge ID; app fetches a 15-minute receipt (`POST /api/devices/telemetry-receipts`) and writes it within 10 seconds.
5. **Cloud Telemetry Ingestion (`deviceAuthMiddleware.js`):**
   - Requires `X-Device-ID`, `X-Device-Timestamp`, `X-Device-Nonce`, and `X-Device-Signature` over `v1\nMETHOD\noriginalUrl\nDEVICE_ID\ntimestamp\nnonce\nsha256(rawBody)`.

---

## 3. Session-Scoped Real-Time & Ephemeral Data Boundaries

- **WebSocket Upgrade (`socketManager.js`):**
  - Rejects `?token=` or `?ticket=` in URL query strings (`401`).
  - Atomically consumes `WebSocketTicket` (60s TTL) via `findOneAndUpdate`.
  - Authorizes `subscribe` per `sessionId` (`citizen` owner, assigned `responder`, `coordinator`, or `admin`).
  - Restricts `subscribe_feed` to `responder`, `coordinator`, and `admin`.
- **MongoDB TTL Isolation:**
  - `WebSocketTicket`: expires after 60s.
  - `DeviceAuthNonce`: expires after replay window.
  - `EmergencySession`: `expiresAt` set to 48 hours after creation.
  - `AuditLog`: persistent append-only security log.

---

## 4. Network & Container Segmentation ([docker-compose.yml](../../docker-compose.yml))

- **`backend-private` network:** Isolates MongoDB, Redis (`--requirepass`, memory-capped), Node API, and Python analytics (`ANALYTICS_MONGODB_URI` restricted to `find` on `emergencysessions`). None expose host ports.
- **`ingress` network:** Only Nginx/frontend (`FRONTEND_BIND_ADDRESS`) and Go gateway (`GATEWAY_BIND_ADDRESS`, `LORA_UDP_PORT`) publish bound host ports (loopback by default in development).
