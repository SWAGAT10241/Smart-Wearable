# TrailGuard / SWAAS — Application Threat Model

**Companion Audit:** [SECURITY_AUDIT.md](../../SECURITY_AUDIT.md) · **Requirements:** [SECURITY-REQUIREMENTS.md](SECURITY-REQUIREMENTS.md)

---

## 1. Protected Assets

1. **Biometric & Location Telemetry:** Heart rate, SpO2, IMU fall state, GPS coordinates (`latitude`, `longitude`, `altitude`).
2. **Cryptographic Identities & Keys:** Device Ed25519 private keys (ESP32-S3 NVS), `DEVICE_AUTHORITY_PRIVATE_KEY`, `JWT_SECRET`, `SESSION_SECRET`, `EMERGENCY_DOSSIER_RSA_PRIVATE_KEY`.
3. **Emergency Coordination Integrity:** Active `EmergencySession` state, responder dispatch assignments, and fail-closed `AuditLog` records.
4. **User Accounts & Emergency Contacts:** Credentials, OAuth tokens, phone numbers, and role assignments (`citizen`, `responder`, `coordinator`, `admin`).

---

## 2. Trust Boundaries & Data Flow

```text
[Tier 1: ESP32-S3 Wearable]
   |  (TB-1: BLE GATT / Physical Radio — LoRa SX1278)
   v
[Tier 2: Mobile Companion App]
   |  (TB-2: Public Internet — HTTPS / Ed25519 Signed Ingest)
   v
[Tier 3: Edge Proxy / Go Gateway / Express 5 Backend / MongoDB + Redis]
   |  (TB-3: Authenticated HTTPS REST & /live WebSocket + Single-Use Ticket)
   v
[Tier 4: Rescue Web Dashboard]
```

- **TB-1 (Hardware <-> Mobile / RF):** Untrusted RF airspace (BLE & LoRa) and physical device access.
- **TB-2 (Internet -> Backend API / Gateway):** Untrusted public network clients, spoofed device IDs, replayed telemetry packets, credential stuffing.
- **TB-3 (Backend -> Internal Data & Services):** Internal Compose network (`backend-private`) isolating MongoDB, Redis, Node API, and Python analytics (`ANALYTICS_MONGODB_URI` read-only user).
- **TB-4 (Browser <-> Rescue Web):** Browser storage (XSS risk) and multi-role client sessions.

---

## 3. Threat & Mitigation Matrix

| Threat Category | Attack Vector | Tier / Boundary | Impact | Current Mitigation & Residual Risk |
| :--- | :--- | :--- | :--- | :--- |
| **Spoofed Device Telemetry** | Attacker posts fabricated vitals/falls to `/api/device/readings` using stolen or guessed `deviceId`. | Backend (TB-2) | High | **Mitigated:** `deviceAuthMiddleware.js` enforces Ed25519 signature over canonical request + SHA-256 raw body, ±5m clock window, and single-use `DeviceAuthNonce`. |
| **Unauthorized Device Claiming** | Attacker binds another user's hardware UUID via ID-only API call. | Backend / BLE (TB-1, TB-2) | Critical | **Mitigated:** Legacy `/register` endpoints return `410 Gone`; pairing requires physical 60s button window + Ed25519 challenge signature + backend-signed owner receipt. |
| **BOLA / Cross-User Health Leak** | Citizen or unassigned responder queries another user's `/api/emergency/sessions/:sessionId/historical` or `/ws-ticket`. | Backend (TB-2, TB-3) | Critical | **Mitigated:** Role + assignment checks in `emergencySessionService.js`, `socketManager.js` subscription auth, and fail-closed `AuditLog` (`500 AUDIT_FAILURE` on write failure). |
| **WebSocket Credential Leakage** | Bearer JWT or ticket logged in reverse-proxy/access logs via `/live?token=...`. | Realtime (TB-2) | High | **Mitigated:** Query credentials rejected (`401`); 60s single-use `WebSocketTicket` passed in `Sec-WebSocket-Protocol` and atomically consumed. |
| **NoSQL Injection & Prototype Pollution** | Malicious `$where`, `$ne`, `$regex`, or `__proto__` keys in JSON payloads or query params. | Backend (TB-2) | High | **Mitigated:** `injectionGuard.js` blocks forbidden `$` operators, prototype keys, and depth > 10; Mongoose schema typing + 100kb JSON cap. |
| **Credential Brute Force & Ingestion Flood** | Password guessing on `/api/auth/login` or telemetry spam flooding backend. | Backend (TB-2) | Medium | **Mitigated:** `authLimiter` (20/15m), `telemetryLimiter` (120/1m), `deviceLimiter` (100/15m), `queryLimiter` (120/1m), `apiLimiter` (300/15m). |
| **Log / Error Data Exposure** | Vitals, GPS coordinates, JWTs, or stack traces leaked in server logs or 500 responses. | Backend (TB-3) | High | **Mitigated:** `logger.js` redacts sensitive keys/patterns (`[REDACTED]`); `errorHandler.js` omits stack traces from HTTP responses. |
| **Cleartext LoRa & Reference Drivers** | `hardware/Drivers/sx1278.py` and prototype Python scripts transmit plaintext LoRa/UART/flash data (`C-01`, `C-02`, `H-02`, `H-03` in audit). | Hardware (TB-1) | **Critical (Open in Drivers)** | **Open in reference drivers:** Production must wrap LoRa payloads in authenticated encryption (AES-CCM / ChaCha20-Poly1305) and route telemetry only via encrypted BLE/NVS before field deployment. |
| **BLE "Just Works" Pairing & Missing Dual OTA** | `H-01`, `H-04`, `H-05` in [SECURITY_AUDIT.md](../../SECURITY_AUDIT.md). | Hardware (TB-1) | High (Open) | **Partially mitigated:** Firmware checks Secure Boot V2 + Flash Encryption at boot (`main.c`), but release `sdkconfig.prod`, OOB/Numeric Comparison pairing, and dual OTA partitions remain to be finalized. |
| **Browser Token Storage / XSS** | JWT in `localStorage` (`H-06` in audit) or missing headers. | Frontend (TB-4) | High | **Partially mitigated:** Strict CSP, HSTS, `nosniff`, and `SAMEORIGIN` headers are configured in [vercel.json](../../vercel.json); migration from `localStorage` to `HttpOnly` cookies remains tracked from the audit. |
| **Long-Lived JWTs & Missing Cert Pinning** | 30-day JWTs without refresh rotation (`M-07`) and mobile HTTPS without cert pinning (`M-08`). | Backend / Mobile | Medium | **Open:** Tracked in [SECURITY_AUDIT.md](../../SECURITY_AUDIT.md) for hardening prior to broad production rollout. |
