# TrailGuard / SWAAS — Hardware & External Integrations

**Related Docs:** [ARCHITECTURE.md](../ARCHITECTURE.md) · [POLYGLOT_ARCHITECTURE_PLAN.md](POLYGLOT_ARCHITECTURE_PLAN.md) · [hardware/firmware/README.md](../hardware/firmware/README.md)

---

## 1. Wearable Hardware & Sensor Integrations (`hardware/`)

### Microcontroller & Firmware (`hardware/firmware/`)
- **Target:** `ESP32-S3` running **ESP-IDF 5.3+** with `espressif/libsodium` for on-device Ed25519 signing.
- **Security Provisioning:** Requires Secure Boot V2, Release-mode Flash Encryption, and encrypted `nvs` partition ([partitions.csv](../hardware/firmware/partitions.csv)). Firmware fails closed if security features or matching keypairs are missing.

### Peripheral Drivers (`hardware/Drivers/`)
| Component | Driver / File | Purpose |
| :--- | :--- | :--- |
| **MAX30100** | [max30100.py](../hardware/Drivers/max30100.py), [max30100_micropython.py](../hardware/Drivers/max30100_micropython.py) | Pulse oximetry (heart rate & SpO2) |
| **MPU6050** | [mpu6050.py](../hardware/Drivers/mpu6050.py) | 6-axis IMU (accelerometer/gyroscope for fall kinematics) |
| **SX1278 LoRa** | [sx1278.py](../hardware/Drivers/sx1278.py) | Long-range off-grid RF telemetry/SOS packet relay |
| **ILI9341 + Font** | [ili9341.py](../hardware/Drivers/ili9341.py), [xglcd_font.py](../hardware/Drivers/xglcd_font.py), [Unispace12x24.c](../hardware/Drivers/Unispace12x24.c) | Wearable display rendering |

*(Note: Sensor drivers in `hardware/Drivers/` are MicroPython/reference implementations still being ported into the C ESP-IDF firmware; telemetry characteristic `0002` currently emits `not_integrated` placeholders until integrated.)*

### NimBLE GATT Contract (`hardware/firmware/README.md`)
- Preferred ATT MTU: `515` (challenge writes capped at 512 bytes).
- Physical button opens a 60-second pairing advertisement window (no ID or PII in advertising payload).
- Characteristics:
  - `...0002` **Telemetry:** Emits v1 notifications after a backend-signed 15-minute connection receipt.
  - `...0003` **Command/Control:** Challenge signing (`{ "nonce", "signature" }`), gated to physical pairing window.
  - `...0004` **Device Status:** Encrypted read of device/connection state, uptime, battery, sensor, and risk status.
  - `...0006` **Device Information:** Exposes `deviceId`, `publicKeyPem`, and `protocolVersion`.
  - `...0007` **Authorization:** Accepts backend-signed owner receipt (pairing) and 15-min telemetry session receipt (10s window per connection).

---

## 2. Cloud & Third-Party Service Integrations (`backend/`)

| Integration | Package / Config | Usage |
| :--- | :--- | :--- |
| **MongoDB** | `mongoose`, `mongodb`, `connect-mongo` ([backend/config/db.js](../backend/config/db.js)) | Primary persistence for `User`, `Device`, `EmergencySession` (48h TTL), `WebSocketTicket` (60s TTL), `DeviceAuthNonce`, `AuditLog` |
| **Google OAuth 2.0** | `passport`, `passport-google-oauth20` ([backend/config/passport.js](../backend/config/passport.js)) | Social sign-in via `/api/auth/google` and `/api/auth/google/callback` |
| **Twilio** | `twilio` ([backend/config/env.js](../backend/config/env.js)) | Optional SMS and WhatsApp emergency dispatch (`TWILIO_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_PHONE_NUMBER`, `TWILIO_WHATSAPP_FROM`) |
| **QR Provisioning** | `qrcode` (backend), `@zxing/browser` (frontend) | One-time bootstrap token QR generation and browser scanning for device pairing |

---

## 3. Frontend & Deployment Integrations (`frontend/`, `vercel.json`)

- **Mapping:** `maplibre-gl` rendering topographic/trail map tiles (`https://tiles.openfreemap.org` permitted in [vercel.json](../vercel.json) CSP `img-src`).
- **Hosting & Security Headers:** [vercel.json](../vercel.json) configures Vite build output (`frontend/dist`), SPA rewrites, strict CSP, HSTS, `X-Frame-Options: SAMEORIGIN`, and `Permissions-Policy` (`geolocation=(self)`).

---

## 4. Polyglot Infrastructure Services (`services/`, `docker-compose.yml`)

| Service | Stack | Role |
| :--- | :--- | :--- |
| **`services/gateway-go`** | Go + Redis Pub/Sub | High-concurrency WebSocket (`/live` on TCP `8080`) & LoRa UDP (`9090`) ingestion gateway; verifies tickets via `POST /api/emergency/ws-ticket/verify` on Node backend |
| **`services/analytics-py`** | Python | Biometric & kinematic anomaly analytics service |
| **`services/crypto-rust`** | Rust | High-speed Ed25519 signature verification core |
| **Redis 7** | `redis:7-alpine` | Pub/Sub message bus between Go gateway and backend services |
