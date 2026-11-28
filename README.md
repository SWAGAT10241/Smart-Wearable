# 🛡️ TrailGuard / SWAAS

> **Smart Wearable Assistance & Alert System** — A safety-critical, local-first IoT ecosystem protecting hikers, alpine lone workers, and vulnerable individuals with biometric tracking, on-device edge fall detection, and real-time emergency dispatch.

[![Smart-Wearable CI](https://github.com/SWAGAT10241/Smart-Wearable/actions/workflows/ci.yml/badge.svg)](https://github.com/SWAGAT10241/Smart-Wearable/actions/workflows/ci.yml)
[![Security Scan](https://github.com/SWAGAT10241/Smart-Wearable/actions/workflows/security.yml/badge.svg)](https://github.com/SWAGAT10241/Smart-Wearable/actions/workflows/security.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

---

## 🧭 4-Tier Zero-Tolerance Architecture

TrailGuard operates across four tightly decoupled tiers, enforcing strict **Local-First Privacy** where continuous background vitals remain on the wearer's device and only explicit emergency packages enter the cloud:

```mermaid
flowchart TD
    subgraph Tier1["1. Wearable Sensing Tier (Hardware)"]
        W["ESP32-S3 Wearable (FreeRTOS / C)"]
        S["Sensors: MAX30100, MPU6050, NEO-6M GPS, LoRa SX1278"]
        W --- S
    end

    subgraph Tier2["2. Mobile Companion Tier (Local-First)"]
        M["React Native / Expo 57 Companion App"]
        LDB[("Encrypted Local SQLite Store<br/>7-Day Rolling Telemetry Buffer")]
        RE["On-Device Edge Risk Engine<br/>(Freefall + Shock + Repose)"]
        M --- LDB
        M --- RE
    end

    subgraph Tier3["3. Cloud Backend & Polyglot Realtime Tier"]
        B["Express 5 / Node.js Coordinator"]
        GO["Go Ingestion Gateway (services/gateway-go)"]
        DB[("MongoDB Database (Ephemeral 48h TTL)")]
        WS["Session-Scoped WebSocket (/live)"]
        B --- DB
        B --- WS
        GO --- DB
        GO --- WS
    end

    subgraph Tier4["4. Monitoring & Rescue Web Tier"]
        R["Vite / React 19 Rescue Dashboard"]
        MAP["MapLibre GL Geospatial Mapping"]
        SCR["Lenis Inertial Smooth Scrolling"]
        PAL["Raycast Command Palette (⌘K)"]
        R --- MAP
        R --- SCR
        R --- PAL
    end

    W -->|"Authenticated BLE Link (ECDH P-256)"| M
    M -->|"Explicit Emergency Package Only (HTTPS / Ed25519)"| B
    B <-->|"Session-Scoped WebSocket (Single-Use Ticket)"| R
    R -->|"Authenticated REST / Rescue Dispatch"| B
```

---

## ⚡ Core Capabilities

- **❤️ Biometric Telemetry:** Real-time photoplethysmography ($SpO_2$ blood oxygen & heart rate) via `MAX30100`.
- **🚨 Edge Fall Detection:** 6-axis IMU acceleration spike and immobility detection computed directly on-device without cloud latency.
- **📍 Emergency Location & LoRa:** Dual-path GPS coordinate relay with long-range 15km sub-GHz LoRa beacon fallback.
- **🔒 Local-First Privacy (Invariant 1):** Continuous telemetry stays in a 7-day rolling on-device SQLite buffer; cloud upload occurs **only** during active emergencies ($\le 6$ hours historical bound).
- **🛡️ Cryptographic Device Identity (Invariant 4):** Pre-provisioned Ed25519 asymmetric signatures (`X-Device-Signature`) with anti-replay nonces and SHA-256 payload digests.
- **🎫 Ephemeral Single-Use WebSockets (Invariant 5 & 6):** 60-second tickets consumed via subprotocol handshake (`trailguard, ticket.<ticket>`). No credentials in URL query strings.
- **🏃 Modern Tactical Web Experience:** Lenis inertial smooth scrolling, Raycast-style command palette (`⌘K`), strict OKLCH design tokens with 3D tactile dew drops, and gradient area-fill SVG sparklines.
- **⚖️ Fail-Closed Security Audit Logging (Invariant 3):** Pre-read immutable write to `AuditLog`. If the audit write fails, operation immediately throws `AUDIT_FAILURE` (HTTP 500) and zero health data is returned.

---

## 🚀 Quickstart (Run Full Stack)

### Prerequisites
- **Node.js:** `v22.13.0+`
- **pnpm:** `v10+` / `v11+`
- **MongoDB:** `v6.0+` (local instance or MongoDB Atlas)

### 1. Clone & Install Dependencies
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

### 3. Start the Subsystems

Run services in separate terminals:

```bash
# Terminal 1: Backend Coordinator (http://localhost:3000)
cd backend && pnpm dev

# Terminal 2: Web Rescue Dashboard (http://localhost:5173)
cd frontend && pnpm dev

# Terminal 3: Mobile Companion (Expo)
cd mobile && pnpm start

# Terminal 4 (Optional): Go Ingestion Gateway
cd services/gateway-go && go run cmd/server/main.go
```

---

## 📂 Repository Layout

```text
TrailGuard/
├── backend/            # Express 5 REST APIs, WebSocket Manager, Ed25519 device auth
├── frontend/           # React 19 / Vite rescue dashboard, Lenis, MapLibre GL, Command Palette
├── mobile/             # React Native / Expo 57 companion app (Local SQLite & BLE)
├── hardware/           # ESP32-S3 FreeRTOS C firmware, sensor drivers, & LoRa beacon
├── services/           # Polyglot services (services/gateway-go ingestion gateway)
├── docs/               # Architecture decision records & polyglot roadmap blueprints
├── .agents/rules/      # Pre-deployment security checklist, atomic PRs, OKLCH standards, anti-slop
├── AGENTS.md           # AI Agent directives, file ownership, & safety invariants
├── ARCHITECTURE.md     # System component topology, sequence diagrams, & RBAC matrix
├── SECURITY.md         # Vulnerability disclosure policy
└── SECURITY_AUDIT.md   # Comprehensive 30-item multi-tier security audit
```

---

## 🧪 Testing & Verification

Multi-tier regression suites run automatically on every Pull Request:

```bash
# Backend in-memory unit & security suites
cd backend && pnpm test

# Frontend component & client tests (Vitest) + Production build
cd frontend && pnpm run test:run && pnpm run build

# Mobile companion syntax & project health
cd mobile && node scripts/check-syntax.js && pnpm exec expo-doctor

# Hardware Python toolchain checks
python3 -m compileall -q hardware

# Go Ingestion Gateway unit test suite
cd services/gateway-go && go test -v ./...
```

---

## 🚀 Active Roadmap & Architectural Proposals

We are actively developing **[Phase 2: Mobile Local-First Privacy & Edge Risk Engine](https://github.com/SWAGAT10241/Smart-Wearable/milestone/4)** on the `SWAAS` branch:

- 📢 **Phase 2 Planning:** [Discussion #153](https://github.com/SWAGAT10241/Smart-Wearable/discussions/153)
- 💡 **Strategic Ideas & Proposals:** [Discussion #154](https://github.com/SWAGAT10241/Smart-Wearable/discussions/154)
- 🌐 **Polyglot Architecture RFC:** [Discussion #158 (Rust + Go + Node.js + Python)](https://github.com/SWAGAT10241/Smart-Wearable/discussions/158)
- 📄 **Technical Blueprints:** [Polyglot Architecture Plan](docs/POLYGLOT_ARCHITECTURE_PLAN.md) · [Strategic Roadmap](STRATEGIC_REPOSITORY_ROADMAP.md)

---

## 📖 In-Depth Documentation

For exhaustive technical references, consult the **[Official SWAAS GitHub Wiki](https://github.com/SWAGAT10241/Smart-Wearable/wiki)** and repository specifications:

| Guide / Specification | Topic |
| :--- | :--- |
| **[System Architecture](ARCHITECTURE.md)** | 4-Tier Zero-Tolerance architecture, sequence diagrams, and RBAC matrix |
| **[Agent Directives & Rules](AGENTS.md)** | 10 Zero-tolerance invariants, 6 specialized personas, and boundaries |
| **[Security Audit](SECURITY_AUDIT.md)** | 30-Point security assessment and vulnerability remediations |
| **[Pre-Deployment Checklist](.agents/rules/pre-deployment-security.md)** | Mandatory 20-point verification checklist across 4 security domains |
| **[Color Standards](.agents/rules/color-standards.md)** | Strict OKLCH and Hex exclusivity for theme tokens and 3D depth |
| **[Atomic PR Workflow](.agents/rules/pr-workflow.md)** | Isolated, reviewable PR rules (<300 lines of functional diff) |
| **[Polyglot Architecture Plan](docs/POLYGLOT_ARCHITECTURE_PLAN.md)** | 4-Language backend specification (Rust + Go + Node.js + Python) |

---

## 📄 License & Safety Notice

Distributed under the **MIT License**. See [LICENSE](LICENSE) for details.

> ⚠️ **Safety Disclaimer:** SWAAS / TrailGuard is an assistive engineering platform and does not replace certified search-and-rescue beacons, satellite communicators, or professional medical devices.
