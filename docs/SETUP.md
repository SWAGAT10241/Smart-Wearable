# TrailGuard / SWAAS — Local Setup & Environment Guide

**Related Docs:** [README.md](../README.md) · [DEPLOYMENT_RUNBOOK.md](DEPLOYMENT_RUNBOOK.md) · [docker-compose.yml](../docker-compose.yml)

---

## 1. Prerequisites

| Tier | Required Tooling |
| :--- | :--- |
| **Backend (`backend/`)** | Node.js `>= 18` (CI uses Node `22`), `pnpm@12.21.0`, MongoDB 7 (local or Docker) |
| **Frontend (`frontend/`)** | Node.js `>= 18` (CI uses Node `22`), `pnpm@11.20.0` |
| **Mobile (`mobile/`)** | Node.js `>= 18`, `pnpm@12.4.2`, Expo CLI / Android Studio or Xcode (or Expo Go for non-native UI checks) |
| **Hardware (`hardware/`)** | Python `3.11+` (for driver syntax checks); ESP-IDF `5.3+` configured for `esp32s3` (for firmware builds) |
| **Polyglot Services (`services/`)** | Optional: Docker & Docker Compose, Go (`gateway-go`), Rust (`crypto-rust`), Python (`analytics-py`) |

---

## 2. Environment Files

Initialize `.env` files across `backend/`, `frontend/`, and `mobile/` from templates:

```bash
bash scripts/setup-env.sh
```

For Docker Compose at the repository root, copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

### Root / Docker Compose Variables ([.env.example](../.env.example))
- `MONGO_ROOT_USER`, `MONGO_ROOT_PASSWORD`, `MONGO_DB_NAME`
- `ANALYTICS_MONGODB_URI` *(optional read-only analytics URI)*
- `JWT_SECRET`, `SESSION_SECRET` *(use at least 32 random bytes)*
- `EMERGENCY_DOSSIER_RSA_PRIVATE_KEY` *(optional RSA private key for pre-incident dossier decryption)*
- `CLIENT_URLS` *(comma-separated allowed CORS origins, e.g. `http://localhost:5173`)*
- `REDIS_PASSWORD`, `REDIS_MAXMEMORY`, `REDIS_CONTAINER_MEMORY_LIMIT`
- `FRONTEND_BIND_ADDRESS`, `FRONTEND_PORT`, `GATEWAY_BIND_ADDRESS`, `GATEWAY_PORT`, `LORA_UDP_PORT`
- `VITE_API_URL`, `VITE_WS_URL`

### Backend Direct Variables ([backend/config/env.js](../backend/config/env.js))
- `NODE_ENV` (`development` | `test` | `production`), `PORT` (default `3000`)
- `MONGODB_URI` (default `mongodb://localhost:27017/trailguard`)
- `CLIENT_URLS` / `CLIENT_URL` (default `http://localhost:5173`)
- `JWT_SECRET`, `SESSION_SECRET`, `EMERGENCY_DOSSIER_RSA_PRIVATE_KEY`
- Optional Google OAuth & One Tap: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_CALLBACK_URL`
- Optional Multi-Host WebSocket Pub/Sub Failover: `REDIS_HOST`, `REDIS_PORT` (default `6379`), `REDIS_PASSWORD`
- Optional Twilio alerts: `TWILIO_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_PHONE_NUMBER`, `TWILIO_WHATSAPP_FROM`

### Frontend Variables ([frontend/.env.example](../frontend/.env.example))
```env
VITE_API_URL=http://localhost:3000/api
VITE_WS_URL=ws://localhost:3000/live
VITE_APP_NAME=TrailGuard
VITE_GOOGLE_CLIENT_ID=
```

---

## 3. Running Each Tier Locally

### A. Backend API (`backend/`)
```bash
cd backend
pnpm install
pnpm run dev
```
Verify readiness:
- Liveness: `http://localhost:3000/livez`
- Readiness (checks MongoDB): `http://localhost:3000/readyz`

Useful backend helper scripts (see [backend/package.json](../backend/package.json)):
- Generate device authority keys: `pnpm run generate-device-authority-keys`
- Provision a hardware public key: `pnpm run provision-device`
- Run ESP32 simulator: `pnpm run simulate`

### B. Rescue Web Dashboard (`frontend/`)
```bash
cd frontend
pnpm install
pnpm run dev
```
Opens Vite dev server (default `http://localhost:5173`).

### C. Mobile Companion App (`mobile/`)
```bash
cd mobile
pnpm install
pnpm start
```
For Android/iOS native builds (required for `react-native-ble-manager` and `@notifee/react-native`):
```bash
pnpm run android
# or
pnpm run ios
```

### D. Hardware Firmware (`hardware/firmware/`)
With ESP-IDF `5.3+` sourced in your shell:
```bash
cd hardware/firmware
idf.py set-target esp32s3
idf.py menuconfig
idf.py build
idf.py -p <SERIAL_PORT> flash monitor
```
*(Production devices require Secure Boot V2 and Flash Encryption enabled before key generation; see [hardware/firmware/README.md](../hardware/firmware/README.md).)*

### E. Unified Verification & Backup Scripts (`scripts/`)
- Full multi-tier verification gate: `bash scripts/check-all.sh`
- MongoDB backup utility: `bash scripts/backup-mongodb.sh`

---

## 4. Full-Stack Docker Compose (Optional)

To run MongoDB, Redis, Node backend, Go WebSocket/LoRa gateway, and Nginx frontend together (see [DEPLOYMENT_RUNBOOK.md](DEPLOYMENT_RUNBOOK.md)):
```bash
docker compose up -d --build
```
To include the optional **Phase 1 PostgreSQL + TimescaleDB** polyglot store (`backend/database/postgres/001_polyglot_schema.sql` with hypertables, immutable `audit_logs`, and `outbox_events` for `backend/services/outboxEventService.js`):
```bash
docker compose --profile polyglot up -d
```
Check health via `GET http://127.0.0.1:8080/health` (gateway) or `GET http://127.0.0.1/readyz`.
