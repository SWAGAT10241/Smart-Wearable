# TrailGuard / SWAAS — Product Requirements Document (PRD)

**Product:** SWAAS (Smart Wearable Assistance & Alert System) / TrailGuard  
**Version:** 2.0.0  
**Related Docs:** [AGENTS.md](../AGENTS.md) · [ARCHITECTURE.md](../ARCHITECTURE.md) · [STRATEGIC_REPOSITORY_ROADMAP.md](../STRATEGIC_REPOSITORY_ROADMAP.md) · [SECURITY_AUDIT.md](../SECURITY_AUDIT.md)

---

## 1. Problem Statement & Vision

Hikers, mountaineers, lone field workers, and vulnerable individuals frequently operate in environments where cellular connectivity is intermittent or absent and delayed emergency response can be fatal. TrailGuard combines a hardware wearable (`ESP32-S3`), a local-first mobile companion (`React Native / Expo`), an incident-scoped cloud coordinator (`Express 5 / MongoDB`), and a rescue monitoring dashboard (`Vite / React`) to detect emergencies early while protecting user privacy during normal life.

---

## 2. Target User Personas & Roles

| Role | Primary Surface | Core Responsibilities |
| :--- | :--- | :--- |
| **Citizen (Wearable Owner)** | Mobile App & Wearable | Pair hardware over BLE, view personal vitals/trail telemetry, trigger SOS or cancel false-positive fall countdowns, approve/reject bounded history share requests. |
| **Responder** | Rescue Web Dashboard | Join or respond to assigned active emergency sessions, monitor live GPS/vitals/risk streams, review bounded 6-hour pre-incident replay. |
| **Coordinator** | Rescue Web Dashboard | Triage all active emergency sessions, assign responders, escalate/resolve incidents, inspect session audit trails. |
| **Admin** | Rescue Web Dashboard / CLI | Manage users, roles, devices, system health, and security/audit compliance. |

*(Enforced in [backend/config/permissions.js](../backend/config/permissions.js) and [AGENTS.md](../AGENTS.md).)*

---

## 3. 4-Tier System Scope

```
[1. ESP32-S3 Wearable] --(Authenticated BLE)--> [2. Mobile Companion]
         |                                                |
    (LoRa SX1278 fallback)                      (Emergency / Consent HTTPS)
         v                                                v
[Gateway / UDP] ------------------------------> [3. Cloud Backend (/api, /live)]
                                                          |
                                               (Single-Use WS Ticket + REST)
                                                          v
                                                [4. Rescue Web Dashboard]
```

### Tier 1 — Wearable Sensing (`hardware/`)
- **Hardware:** ESP32-S3 MCU, MAX30100 (HR / SpO2), MPU6050 (IMU / fall kinematics), NEO-6M GPS, LoRa SX1278 transceiver, ILI9341 display.
- **Security:** Secure Boot V2, Flash Encryption, encrypted NVS, on-device Ed25519 keypair, physical button-gated 60-second BLE pairing window.

### Tier 2 — Mobile Companion (`mobile/`)
- **Capabilities:** Account auth, BLE device scanning/pairing (`react-native-ble-manager`), live dashboard, SOS trigger, GPS/sensors/notifications (`expo-location`, `expo-sensors`, `@notifee/react-native`), local storage (`expo-sqlite`), secure key/token storage (`expo-secure-store`).
- **Target Invariant vs. Current Gap:** Continuous vitals/location telemetry is intended to remain local in an encrypted rolling 7-day SQLite buffer and upload only during an emergency (plus at most 6 hours prior) or an approved history request. Currently, `HistoryScreen` still calls cloud history APIs and the encrypted local buffer is an active Phase 2 milestone (see [STRATEGIC_REPOSITORY_ROADMAP.md](../STRATEGIC_REPOSITORY_ROADMAP.md)).

### Tier 3 — Cloud Backend & Polyglot Services (`backend/`, `services/`)
- **Core Coordinator (`backend/`):** Express 5 REST API, MongoDB (`mongoose`), single-use `WebSocketTicket` (60s TTL), `EmergencySession` (48h TTL), fail-closed `AuditLog`, Ed25519 device auth (`DeviceAuthNonce` replay window ±5 min), redacted structured logging.
- **Polyglot Services (`services/`):**
  - `gateway-go`: High-concurrency WebSocket & LoRa UDP gateway backed by Redis Pub/Sub.
  - `analytics-py`: Biometric & kinematic anomaly analytics service.
  - `crypto-rust`: Rust Ed25519 verification engine.

### Tier 4 — Rescue Web Dashboard (`frontend/`)
- **Capabilities:** React 19 + Vite + Tailwind v4 UI, MapLibre GL live trail/incident mapping, SVG telemetry charts, QR scanner (`@zxing/browser`) for device pairing, session-scoped WebSocket updates, offline-ready basecamp PWA support.

---

## 4. Core Functional Requirements

1. **Cryptographic Device Provisioning & Pairing**
   - Trusted operator provisions device public key (`provision-device` CLI) and generates a one-time bootstrap token.
   - Citizen scans QR, requests a pairing challenge (`POST /api/devices/pairing-challenges`), device signs canonical challenge via BLE, backend verifies Ed25519 signature and issues signed owner receipt.
   - Legacy ID-only device registration (`POST /api/device/register`, `POST /api/devices/register`) is permanently disabled (`410 Gone`).
2. **Emergency Session Lifecycle**
   - Citizens or admins initiate emergency sessions (`POST /api/emergency/sessions`).
   - Responders/coordinators receive real-time alerts via authenticated WebSocket (`/live` with single-use `ticket.<id>` subprotocol).
   - Owners/admins can cancel; responders/coordinators can escalate or resolve (`PATCH /api/emergency/sessions/:sessionId/status`).
   - Live location and risk score updates flow during active incidents.
3. **Bounded, Audited Historical Access**
   - Responders/coordinators can query `GET /api/emergency/sessions/:sessionId/historical` strictly within the preceding **6 hours** (capped at 100 readings per sensor type).
   - Every access must persist an `AuditLog` record **before** reading health/location data; if audit logging fails, the endpoint fails closed with `500 AUDIT_FAILURE`.
4. **Consent-Based Multi-Day History Requests**
   - Authorized users may request bounded historical slices via `/api/history-requests`, requiring explicit device owner approval before data is fulfilled and audited.

---

## 5. Non-Functional & Safety Requirements

- **Privacy:** Local-first target architecture; no unredacted PII, JWTs, GPS coordinates, or vitals in logs (`backend/utils/logger.js`).
- **Ephemeral Data:** `WebSocketTicket` expires in 60s; `EmergencySession` carries a 48h `expiresAt` MongoDB TTL index.
- **Transport & App Security:** Helmet headers, strict CORS allowlist, 100KB JSON body cap, tiered rate limiters (`authLimiter`, `telemetryLimiter`, `deviceLimiter`, `queryLimiter`, `apiLimiter`), acyclic module graph enforced by `dependency-cruiser`.
- **Resilience:** Graceful health probes (`/livez`, `/readyz`), LoRa fallback path for cellular dead zones, fail-closed security defaults everywhere.

---

## 6. Out of Scope (Current Version)

- Direct medical diagnosis or FDA-cleared clinical monitoring.
- Unbounded cloud storage of continuous non-emergency health telemetry.
- Unauthenticated public WebSocket telemetry feeds.
