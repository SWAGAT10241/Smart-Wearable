# ⚙️ SWAAS Backend API & Realtime Service

> Express 5 / Node.js backend acting as an incident coordinator, cryptographic device authority, and session-scoped real-time event broker for the TrailGuard ecosystem.

---

## 🏗️ Architecture & Core Responsibilities

The backend enforces strict **Controller-Service separation** and adheres to safety-critical invariants:

- **Incident Coordinator:** Not a continuous health data lake. Normal health telemetry stays on-device; cloud ingestion is strictly emergency-bounded ($\le 6$ hours).
- **Cryptographic Device Ingestion:** Hardware requests are authenticated using pre-provisioned Ed25519 digital signatures (`X-Device-Signature`), SHA-256 payload digests, and anti-replay nonces.
- **Fail-Closed Security Auditing (Invariant 3):** Access to protected historical health records must record an immutable entry to `AuditLog` *before* reading from the database; fails closed with `AUDIT_FAILURE` (HTTP 500) if the log write fails.
- **Ephemeral Retention (Invariant 5):** Automatic MongoDB TTL indexes purge WebSocket tickets in 60 seconds and emergency sessions in 48 hours.
- **Session-Scoped WebSockets (Invariant 6):** Real-time telemetry is delivered via single-use tickets over `/live` using subprotocol authentication (`trailguard, ticket.<ticket>`). No query-string credentials.
- **Polyglot Gateway Integration:** Interfaces with the standalone Go ingestion gateway (`services/gateway-go`) for high-concurrency binary stream unpacking and pub/sub routing.

---

## 📂 Subsystem Structure

```text
backend/
├── config/              # Frozen, schema-validated config (env.js, db.js pooling, features.js flags)
├── controllers/         # Request validation & HTTP dispatching (asyncHandler, AppError)
├── services/            # Pure business logic & cryptography (devicePairingService, emergencySessionService)
├── routes/              # Thin Express route definitions with rate limiters (authLimiter, telemetryLimiter)
├── models/              # Mongoose schemas with automated TTL purge indexes (EmergencySession, WebSocketTicket)
├── realtime/            # Session-scoped WebSockets (socketManager.js) & Redis RESP2 Pub/Sub (redisPubSub.js)
├── middleware/          # Security, rate limiting, and latency metrics (deviceAuthMiddleware, latencyMetrics)
├── scripts/             # Authority key generation & device provisioning CLIs
├── tests/               # In-memory Jest & security regression test suites
└── server.js            # HTTP/WebSocket server entry point
```

---

## 🔐 Environment Configuration

Create a local `backend/.env` file from `.env.example`:

| Variable | Required | Default / Description |
| :--- | :---: | :--- |
| `PORT` | No | `3000` — HTTP server port |
| `NODE_ENV` | Yes | `development` / `production` / `test` |
| `MONGODB_URI` | Yes | MongoDB connection string (e.g. `mongodb://127.0.0.1:27017/trailguard`) |
| `CLIENT_URLS` | Yes | Comma-separated allowed CORS origins (e.g. `http://localhost:5173`) |
| `JWT_SECRET` | Yes | Strong secret for signing user tokens ($\ge 16$ chars required in production; $\ge 32$ recommended) |
| `SESSION_SECRET` | Yes | Express session signing secret |
| `DEVICE_AUTHORITY_PRIVATE_KEY` | Recommended | Ed25519 PEM private key for signing BLE telemetry receipts |
| `EMERGENCY_DOSSIER_RSA_PRIVATE_KEY` | Optional | RSA private key ($\ge 2048$-bit) for decrypting mobile emergency dossiers |
| `GOOGLE_CLIENT_ID` | Optional | Google OAuth 2.0 & GIS One Tap client ID |
| `REDIS_HOST` | Optional | Redis host for cross-instance WebSocket RESP2 Pub/Sub failover (`REDIS_PORT` `6379`, `REDIS_PASSWORD`) |
| `MONGODB_MAX_POOL_SIZE` | Optional | `25` — Max MongoDB pool connections (`MONGODB_MIN_POOL_SIZE` `5`, clamped `<= max`) |
| `MONGODB_SERVER_SELECTION_TIMEOUT_MS` | Optional | `5000` — Server selection timeout (`MONGODB_SOCKET_TIMEOUT_MS` `45000`, `MONGODB_MAX_IDLE_TIME_MS` `30000`) |
| `FEATURE_*` | Optional | Env-driven feature flags (`FEATURE_GOOGLE_ONE_TAP`, `FEATURE_SMS_ALERTS`, `FEATURE_WHATSAPP_ALERTS`, `FEATURE_HISTORY_PULL_REQUESTS`, `FEATURE_BLE_PAIRING`, `FEATURE_DEMO_SIMULATOR`) |

---

## 🚀 Getting Started

### 1. Install Dependencies
```bash
cd backend
corepack enable
pnpm install
```

### 2. Verify Server Syntax
```bash
node --check server.js
```

### 3. Run Development Server
```bash
pnpm dev
```
The server will start at `http://localhost:3000` with hot-reloading.

---

## 🛠️ CLI Utilities & Device Provisioning

Hardware devices must be provisioned before pairing:

```bash
# 1. Generate Ed25519 Device Authority Keys
pnpm generate-device-authority-keys -- \
  --private-key-file device-authority-private.pem \
  --public-key-file device-authority-public.txt

# 2. Provision Hardware Device Public Key
pnpm provision-device -- \
  --device-id "d3b07384-d113-4696-b516-e522961d7647" \
  --public-key-file device-public.key \
  --device-name "TrailGuard S3-Alpha" \
  --qr-output pairing-qr.svg
```

---

## 📡 API Endpoint Overview

All API endpoints include an `X-Request-ID` correlation header and standardized error responses (`{ "error": "...", "code": "...", "requestId": "..." }`).

| Route Group | Path | Key Capabilities |
| :--- | :--- | :--- |
| **Auth** | `/api/auth` | Local registration/login, Google OAuth & One Tap (`/google/config`, `/google/one-tap`), `complete-profile`, `GET /me` |
| **Device Pairing** | `/api/devices/pairing-challenges` | Ed25519 challenge-response pairing + BLE telemetry receipts (`/telemetry-receipts`) |
| **Device Inventory**| `/api/devices` | User device listing, renaming, status updates |
| **Emergency** | `/api/emergency` | Active sessions, 60s WS tickets (`/ws-ticket`), 6h historical replay |
| **Telemetry** | `/api/vitals`, `/api/location` | Ephemeral sensor ingestion during active emergency sessions |
| **Health** | `/api/health`, `/livez`, `/readyz` | Liveness/readiness probes plus rolling `p50`/`p95`/`p99` API latency metrics and active feature flags |
| **Realtime** | `/live` | Session-scoped WebSockets authenticated via single-use tickets |

---

## 🧪 Testing & Pre-Deployment Verification

All changes must pass automated regression testing and the **[20-Point Pre-Deployment Security Checklist](../.agents/rules/pre-deployment-security.md)**:

```bash
# Run isolated in-memory unit & security test suites
pnpm test

# Run individual security hardening suite
./node_modules/.bin/jest tests/securityHardening.test.js tests/deviceAuth.test.js
```
