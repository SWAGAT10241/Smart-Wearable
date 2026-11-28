# Contributing to SWAAS / TrailGuard

Thank you for your interest in contributing to **SWAAS / TrailGuard** (Smart Wearable Assistance & Alert System)! We welcome contributions across firmware, mobile, backend, web dashboard, and security engineering.

---

## 🏗️ 4-Tier Zero-Tolerance Architecture

TrailGuard operates across 4 decoupled, privacy-preserving tiers:

1. **Hardware / Wearable (`hardware/`)**: ESP32-S3 firmware with BLE peripheral, secure boot, flash encryption, Ed25519 signing keys, and sub-GHz LoRa beacon fallback.
2. **Companion Mobile App (`mobile/`)**: React Native / Expo 57 companion app maintaining an encrypted local rolling 7-day SQLite buffer and on-device kinematic edge risk engine.
3. **Cloud Backend & Realtime (`backend/`, `services/gateway-go/`)**: Node.js/Express incident coordinator and Go high-concurrency ingestion gateway. Telemetry is local-first; the backend receives bounded packages ($\le 6$ hours) **only** during an authorized emergency.
4. **Web Rescue Dashboard (`frontend/`)**: React 19 / Vite 6 / MapLibre GL tactical monitoring console with Lenis inertial smooth scrolling, Raycast command palette (`⌘K`), and session-scoped WebSockets.

---

## 🛠️ Development Setup & Prerequisites

- **Node.js**: `v22.13.0+`
- **Package Manager**: `pnpm` (`v10+` / `v11+`)
- **MongoDB**: `v6.0+` (local instance or MongoDB Atlas)
- **Go**: `1.22+` (for `services/gateway-go`)
- **Python**: `3.11+` (for hardware toolchain and sensor drivers)

### 1. Clone the Repository
```bash
git clone https://github.com/SWAGAT10241/Smart-Wearable.git
cd Smart-Wearable
corepack enable
pnpm install
```

### 2. Configure Environment Files
Copy the provided `.env.example` templates across each subsystem:
```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
cp mobile/.env.example mobile/.env
```

### 3. Run Subsystems Locally
Run each service in its own terminal:
```bash
# Terminal 1: Backend Coordinator
cd backend && pnpm dev

# Terminal 2: Web Rescue Dashboard
cd frontend && pnpm dev

# Terminal 3: Mobile Companion
cd mobile && pnpm start

# Terminal 4 (Optional): Go Ingestion Gateway
cd services/gateway-go && go run cmd/server/main.go
```

---

## 🌿 Branching & Atomic PR Workflow (Rule 10)

All contributors must adhere to our **[Atomic PR Workflow](.agents/rules/pr-workflow.md)**:

- **Main Branch**: Production release branch.
- **SWAAS Branch**: Active integration and staging branch. All PRs target `SWAAS`.
- **Atomic Pull Requests (No Mega-PRs)**: Break down tasks into small, isolated PRs capped at **under 300 lines of functional diff**. Every PR must be independently buildable and testable.
- **Commit Messages**: Follow [Conventional Commits](https://www.conventionalcommits.org/):
  - `feat:` A new feature or capability
  - `fix:` A bug fix
  - `docs:` Documentation only changes
  - `test:` Adding or updating regression tests
  - `refactor:` Code change that neither fixes a bug nor adds a feature
  - `chore:` Dependency bumps or build tool updates

---

## 🔒 Mandatory Architectural Invariants

Every contribution must strictly uphold the **[10 Mandatory Invariants](AGENTS.md)**:

1. **Local-First Privacy:** Never implement continuous telemetry streaming to the backend. Normal telemetry stays on the companion device in a rolling 7-day SQLite buffer.
2. **Emergency-Bounded Cloud Sharing:** Cloud ingestion is strictly unlocked only during confirmed SOS or uncancelled fall countdowns ($\le 6$ hours history bound).
3. **Fail-Closed Security Audit Logging:** Protected health data queries must write to `AuditLog` *before* reading from the database; throws `AUDIT_FAILURE` (HTTP 500) if the audit write fails.
4. **Cryptographic Device Ingestion:** Hardware requests prove identity via Ed25519 digital signatures (`X-Device-Signature`) and anti-replay nonces. Never trust client-provided IDs.
5. **Ephemeral Retention & Automated TTL Cleanup:** 60-second TTL on `WebSocketTicket`; 48-hour TTL on `EmergencySession`.
6. **Session-Scoped Realtime Feeds:** WebSockets authenticate via single-use tickets over `/live` using subprotocol negotiation. Global broadcasts are prohibited.
7. **Structured Redacted Logging:** Never log passwords, tokens, GPS coordinates, heart rate, or SpO2. Always use `logger.js`.
8. **Anti-Slop UI Standard:** Follow [.agents/rules/anti-slop-ui.md](.agents/rules/anti-slop-ui.md).
9. **Strict OKLCH & Hex Color Model:** Follow [.agents/rules/color-standards.md](.agents/rules/color-standards.md). No legacy `hsl()` or raw `rgba()`.
10. **Pre-Deployment Security Checklist:** Follow [.agents/rules/pre-deployment-security.md](.agents/rules/pre-deployment-security.md) (20-point verification).

---

## 🧪 Testing & Verification Gates

Before creating a Pull Request, verify that all automated test suites pass locally with **0 failures**:

```bash
# 1. Backend unit & security suites
cd backend && pnpm test

# 2. Frontend Vitest suite & production build
cd frontend && pnpm run test:run && pnpm run build

# 3. Mobile syntax & health checks
cd mobile && node scripts/check-syntax.js

# 4. Hardware toolchain validation
python3 -m compileall -q hardware

# 5. Go Ingestion Gateway unit tests
cd services/gateway-go && go test -v ./...
```
