# SWAAS / TrailGuard — Unified AI Agent Directives & Architecture

**Project:** SWAAS (Smart Wearable Assistance & Alert System) / TrailGuard  
**Audience:** All Autonomous AI Agents (Google Antigravity, GitHub Copilot, SWE-agent, Claude Code, Cursor) & Human Developers  
**Policy:** Single Source of Truth — Zero-Tolerance Safety, Privacy & Architectural Invariants  
**Companion Audit:** [Security Audit Assessment](SECURITY_AUDIT.md)

---

## 1. System Mission & 4-Tier Architecture

SWAAS / TrailGuard is a safety-critical smart wearable ecosystem designed for hikers, lone workers, and vulnerable individuals. It operates across four tightly decoupled tiers:

```mermaid
flowchart TD
    subgraph Tier1["1. Wearable Sensing Tier (Hardware)"]
        W["ESP32-S3 Wearable"]
        S["Sensors: MAX30100, MPU6050, NEO-6M GPS, LoRa SX1278"]
        W --- S
    end

    subgraph Tier2["2. Mobile Companion Tier (Local-First)"]
        M["React Native / Expo Companion App"]
        LDB[("Encrypted Local SQLite Store<br/>7-Day Rolling Telemetry")]
        RE["On-Device Edge Risk Engine"]
        M --- LDB
        M --- RE
    end

    subgraph Tier3["3. Cloud Backend & Realtime Tier"]
        B["Express 5 / Node.js Backend"]
        DB[("MongoDB Database")]
        WS["Session-Scoped WebSocket (/live)"]
        B --- DB
        B --- WS
    end

    subgraph Tier4["4. Monitoring & Rescue Web Tier"]
        R["Vite / React Rescue Web Dashboard"]
    end

    W -->|"Authenticated BLE Link"| M
    M -->|"Explicit Emergency Package Only (HTTPS)"| B
    B <-->|"Session-Scoped WebSocket (Single-Use Ticket)"| R
    R -->|"Authenticated REST / Rescue Dispatch"| B
```

---

## 2. Naming Conventions & Code Style Standards

All agents must strictly adhere to the following naming conventions across every tier:

| Artifact                   | Convention                            | Examples                                                          |
| :------------------------- | :------------------------------------ | :---------------------------------------------------------------- |
| **React Components**       | `PascalCase`                          | `StatCard.jsx`, `LineTrace.jsx`, `GaugeBar.jsx`, `MiniStats.jsx`  |
| **Custom React Hooks**     | `camelCase` (prefixed with `use`)     | `useUpdatedTime.js`, `useDashboardData.js`, `useHistoryData.js`   |
| **Controllers & Services** | `camelCase` (with descriptive suffix) | `deviceRegistrationController.js`, `devicePairingService.js`      |
| **Routes**                 | `camelCase` (with `Routes` suffix)    | `deviceRegistrationRoutes.js`, `emergencyRoutes.js`               |
| **Utility Functions**      | `camelCase`                           | `formatUpdatedText()`, `calculateRiskScore()`, `sanitizeLog()`    |
| **Constants & Enums**      | `UPPER_SNAKE_CASE`                    | `AUDIT_FAILURE`, `MAX_HISTORICAL_POINTS`, `WS_TICKET_TTL_SECONDS` |
| **Error Classes**          | `PascalCase` (ending in `Error`)      | `AppError` (backend), `ApiError` (frontend/mobile)                |
| **Environment Variables**  | `UPPER_SNAKE_CASE`                    | `JWT_SECRET`, `VITE_API_URL`, `EXPO_PUBLIC_API_URL`               |

---

## 3. The 6 Specialized AI Agent Personas

Work across this repository is partitioned among 6 specialized personas. Every agent invocation must identify its persona and respect file ownership and verification boundaries:

### 🛡️ Agent 1: Security & Cryptography Specialist

- **Scope:** Cross-tier cryptography, Ed25519 device signatures, fail-closed audit logs, role-based access control.
- **Owned Files:** `backend/middleware/deviceAuthMiddleware.js`, `backend/middleware/authMiddleware.js`, `backend/models/DeviceAuthNonce.js`, `backend/models/AuditLog.js`, `backend/services/deviceAuthorizationReceiptService.js`, `backend/utils/logger.js`, `SECURITY.md`, `SECURITY_AUDIT.md`.
- **Forbidden Files:** Frontend/Mobile UI code (`frontend/src/components/*`, `mobile/src/screens/*`), sensor drivers.
- **Verification Gate:** `cd backend && ./node_modules/.bin/jest tests/securityHardening.test.js tests/deviceAuth.test.js`

### ☁️ Agent 2: Cloud Backend & Realtime Architect

- **Scope:** Express 5 REST APIs, session-scoped WebSockets, ephemeral TTL collections, rate limiting, and database models.
- **Owned Files:** `backend/server.js`, `backend/app.js`, `backend/routes/*`, `backend/controllers/*`, `backend/services/*`, `backend/realtime/*`, `backend/models/*`, `backend/config/*`, `backend/tests/phase1Integration.test.js`.
- **Forbidden Files:** Firmware C code, mobile UI presentation.
- **Verification Gate:** `cd backend && ./node_modules/.bin/jest tests/securityHardening.test.js tests/socketManager.test.js tests/emergencyModels.test.js tests/webSocketTicketService.test.js tests/phase1Integration.test.js`

### 📱 Agent 3: Mobile & Edge Risk Engine Specialist

- **Scope:** React Native / Expo 57 companion app, local SQLite rolling 7-day telemetry buffer, on-device risk engine.
- **Owned Files:** `mobile/src/*`, `mobile/scripts/*`.
- **Forbidden Files:** Backend server routes, firmware memory maps, web dashboard styles.
- **Verification Gate:** `cd mobile && node scripts/check-syntax.js`

### ⚡ Agent 4: Hardware & Firmware Engineer

- **Scope:** ESP32-S3 FreeRTOS/C, NimBLE Bluetooth stack, sensor drivers (MAX30100, MPU6050, GPS, LoRa), Flash Encryption & Secure Boot.
- **Owned Files:** `hardware/*`.
- **Forbidden Files:** Cloud Node.js backend, React frontend components, mobile application screens.
- **Verification Gate:** Firmware: with ESP-IDF 5.3+ configured for ESP32-S3, run `cd hardware/firmware && idf.py set-target esp32s3 && idf.py build`. Python drivers only: `python3 -m compileall -q hardware` from the repository root.

### 🖥️ Agent 5: Rescue Web & Frontend Specialist

- **Scope:** React 19 / Vite rescue monitoring dashboard, MapLibre GL mapping, SVG telemetry charts, single-use WebSocket ticket consumption.
- **Owned Files:** `frontend/src/*`, `frontend/vite.config.js`.
- **Forbidden Files:** Hardware firmware, backend cryptographic authorization logic.
- **Verification Gate:** `cd frontend && ./node_modules/.bin/vitest run && ./node_modules/.bin/vite build`

### 🧪 Agent 6: QA, Verification & CI/CD Sentinel

- **Scope:** GitHub Actions pipelines, multi-tier automated regression suites, static analysis, syntax and security linters.
- **Owned Files:** `.github/workflows/*`, `backend/tests/*`, `frontend/test/*`.
- **Forbidden Files:** Direct modification of core business logic or crypto keys without audit approval.
- **Verification Gate:** Execute all 4 tier test suites with 0 failures before any merge.

---

## 4. Mandatory Architectural Invariants (Zero-Tolerance Rules)

Every agent MUST uphold the following 7 invariants. **A client-side check is never an authorization control.**

### Invariant 1: Local-First Privacy (No Continuous Cloud Telemetry)

- **Target architecture:** Continuous vitals and location data (heart rate, SpO2, GPS coordinates, accelerometer/gyroscope samples, temperature, pressure) should stay **local** to the mobile device in a rolling 7-day SQLite buffer. This is not enforced by the current mobile storage path: `HistoryScreen` uses `useHistoryData`, which fetches cloud history APIs; an encrypted local telemetry buffer is not yet implemented.
- **Strict Prohibition:** Never implement automatic cloud streaming of normal background health telemetry. The backend is an incident coordinator, NOT a continuous cloud health data lake.

### Invariant 2: Emergency-Bounded Cloud Sharing

- **Target architecture:** Telemetry should leave the user app and enter the cloud backend only during an authorized emergency session (SOS button or uncancelled fall countdown). This is not an enforced current guarantee: prototype/simulator telemetry uploads and mobile cloud history access still exist.
- **Strict Bound:** Cloud sharing is strictly bounded to the active incident plus at most the preceding **6 hours**.
- **Query Cap:** Historical replay queries are capped at a maximum of 100 readings per sensor type.

### Invariant 3: Fail-Closed Security Audit Logging

- All access to protected health and location data (`GET /api/emergency/sessions/:sessionId/historical`) must write an immutable entry to `AuditLog` **before** reading from the database.
- **Enforcement:** If writing the audit record fails for any reason (database timeout, replica failover), the operation must immediately throw `AUDIT_FAILURE` (HTTP 500) and return zero health data. Fail-open behavior is strictly prohibited.

### Invariant 4: Cryptographic Device Authentication

- Hardware devices prove identity via pre-provisioned Ed25519 asymmetric signatures.
- **Required Headers:** `X-Device-ID`, `X-Device-Timestamp`, `X-Device-Nonce`, `X-Device-Signature`.
- **Verification:** The backend computes a SHA-256 digest of the raw request body and verifies the canonical signature against `Device.publicKey`.
- **Replay Protection:** Nonces are stored in `DeviceAuthNonce` with a compound unique index and TTL; request timestamps must fall strictly within a ±5-minute skew window.
- **Prohibition:** Never trust `deviceId` or `userId` in JSON payloads. Never allow ID-only device claiming.

### Invariant 5: Ephemeral Retention & Automated TTL Cleanup

- All emergency sessions and WebSocket authentication tickets are ephemeral:
  - `WebSocketTicket`: Single-use, expires in 60 seconds via MongoDB TTL index (`expireAfterSeconds: 0`), atomically consumed via `findOneAndUpdate`.
  - `EmergencySession`: `expiresAt` is set to 48 hours after creation, independent of resolution or status expiration. Records become eligible for automatic purge at that time via the MongoDB TTL index; deletion occurs on a subsequent TTL sweep.

### Invariant 6: Authenticated, Session-Scoped Real-Time Delivery

- Legacy global WebSocket broadcasts (`clients = new Set()`) are strictly prohibited for telemetry and emergency data.
- **Scoped Routing:**
  - Device telemetry is delivered strictly to the authenticated device owner (`userId`).
  - Live emergency updates (GPS coordinates, vitals summary, risk scores) are delivered strictly to clients with verified subscriptions to that specific `sessionId`.
  - General feed subscribers only receive new session alerts (`emergency_session_created`).

### Invariant 7: Structured Redacted Logging

- Sensitive fields must never appear in application logs.
- **Redacted Fields:** Passwords, JWTs, refresh tokens, pairing challenge nonces, digital signatures, GPS coordinates (`latitude`, `longitude`), vitals (`heartRate`, `spo2`), and phone numbers.
- **Implementation:** Always use `backend/utils/logger.js`. In production, logs are emitted as single-line JSON.

---

## 5. Role-Based Access Control (RBAC) Matrix

| Endpoint / Capability                                |    Citizen     |    Responder     | Coordinator |   Admin    | Notes                                              |
| :--------------------------------------------------- | :------------: | :--------------: | :---------: | :--------: | :------------------------------------------------- |
| `POST /api/emergency/ws-ticket`                      |       ✅       |        ✅        |     ✅      |     ✅     | Single-use 60s ticket for WebSocket upgrade        |
| `POST /api/emergency/sessions`                       |       ✅       |        ❌        |     ❌      |     ✅     | Citizens initiate for own paired devices           |
| `GET /api/emergency/sessions/active`                 |    Own only    |     Assigned     |     All     |    All     | Scoped by role in `emergencySessionService`        |
| `GET /api/emergency/sessions/:sessionId`             |     Owner      |     Assigned     |     All     |    All     | Audited access                                     |
| `PATCH /api/emergency/sessions/:sessionId/status`    | Cancel/Resolve | Escalate/Resolve |     All     |    All     | Only owner/admin can cancel; rescue staff escalate |
| `POST /api/emergency/sessions/:sessionId/location`   |     Owner      |        ❌        |    Admin    |   Admin    | Live GPS updates during active emergency           |
| `POST /api/emergency/sessions/:sessionId/responders` |       ❌       |    Self-join     | Assign any  | Assign any | Assigned user must have `responder` or rescue role |
| `GET /api/emergency/sessions/:sessionId/historical`  |       ❌       |     Assigned     |     All     |    All     | Strict 6h window; fail-closed audit                |
| `GET /api/emergency/sessions/:sessionId/audit`       |       ❌       |        ❌        |     ✅      |     ✅     | Requires `emergency:audit:read`                    |

---

## 6. Prohibited Anti-Patterns (Anti-Hallucination Directives)

1. **NEVER accept raw tokens in WebSocket URL queries:** Do not use `/live?token=...`; query strings leak into access logs. Always use `POST /api/emergency/ws-ticket` to obtain a single-use ticket and send it in the WebSocket subprotocol header (`trailguard, ticket.<ticket>`). Fail closed if ticket acquisition fails; never fall back to URL credentials. The backend must not accept credentials in query parameters.
2. **NEVER swallow audit log errors:** Catching an audit write error without re-throwing causes a fail-open security hole. Always throw `AUDIT_FAILURE` (HTTP 500).
3. **NEVER trust client-provided IDs without ownership validation:** Always verify `Device.userId === req.userId` in the database.
4. **NEVER expose MongoDB internal `_id` in public session routes:** Always use the opaque UUID `sessionId`.
5. **NEVER remove or bypass rate limiters on public endpoints:** Ensure `authLimiter`, `deviceLimiter`, and `telemetryLimiter` remain intact.
6. **NEVER commit plain-text credentials or API secrets:** All secrets must be loaded from validated environment configurations via `config/env.js`.
7. **NEVER invent new database schemas or remove TTL indexes:** All emergency data must expire automatically.
8. **NEVER introduce AI-generated visual slop:** Follow [.agents/rules/anti-slop-ui.md](.agents/rules/anti-slop-ui.md) for all frontend tasks (no clipped gradient headlines, no pinging pill eyebrows, no 60 FPS full-page background canvas orbs, no spinning conic border beams, no nested squircles, and no fake sci-fi HUD jargon).
9. **NEVER mix legacy color models (Strict OKLCH & Hex Exclusivity):** Follow [.agents/rules/color-standards.md](.agents/rules/color-standards.md). All theme tokens, semantic scales, and dynamic palettes must strictly use `oklch(L C H)` or `oklch(L C H / alpha)` for perceptual uniformity across Dark and Light modes. Solid root canvases may use 6-digit Hex (`#FFFFFF`, `#0F172A`). `hsl()`, `hsla()`, and raw legacy RGB formats are strictly prohibited and omitted.
10. **Mandatory Pre-Deployment 20-Point Security Checklist:** Follow [.agents/rules/pre-deployment-security.md](.agents/rules/pre-deployment-security.md). Prior to staging or deploying, all changes across Injection, Auth/BOLA, Secrets/Tokens, and Transport/Audit Logging must be rigorously validated against this checklist.
11. **NEVER introduce circular dependencies (Zero-Tolerance Acyclic Graph):** Follow [.agents/rules/no-circular-dependencies.md](.agents/rules/no-circular-dependencies.md). All frontend and backend modules must strictly adhere to single-direction downward dependency flow. Utilities (`utils/*`) are strict leaf nodes and must NEVER import from `pages/*`, `components/*`, or `context/*`. Any cross-layer lookup must use the Inversion-of-Control registry pattern. Always verify via `dependency-cruiser` before merge.
12. **Photo-Driven & Focused Hero Design System:** Follow [.agents/rules/photo-driven-hero-design.md](.agents/rules/photo-driven-hero-design.md). Enforce Negative Space as the text zone, extract palettes organically from physical hardware, embed domain telemetry into top navigation, and maintain a single clear focal point with low cognitive load.
13. **48-Point Production Readiness Checklist:** Follow [.agents/rules/production-readiness-48-points.md](.agents/rules/production-readiness-48-points.md). Never regress any implemented performance, accessibility, security, or reliability control (`db.js` pooling, `latencyMetrics`, `features.js`, `CircuitBreaker`, `responseCache`, `ToastContext`, `useDebounce`, `aria-invalid`, `PwaUpdateBanner`, `/sw.js` `must-revalidate`, or `totp.js`). Keep the checklist updated as remaining items ship.
14. **Apple-Only Liquid Glass Policy (Zero Non-Apple Leakage):** Follow [.agents/rules/anti-slop-ui.md](.agents/rules/anti-slop-ui.md) Rule 19 and [.agents/rules/motion-standards.md](.agents/rules/motion-standards.md) Rule 13. Liquid glass effects (translucent lens pills, progressive blur headers, refractive overlays) are strictly scoped to **Apple devices only** (`Platform.OS === 'ios'` in `mobile/`, explicit Apple platform/WebKit gating in `frontend/` — never generic `@supports (backdrop-filter: blur())`), and only layered over maps, photography, or rich color. Android, Windows, Linux, and non-Apple browsers must render crisp solid matte surfaces with zero liquid-glass effects. Functional safety micro-interactions (such as **Hold to confirm**) remain cross-platform across Web, iOS, and Android.
15. **4-Number Dashboard Spacing System (Pure `rem`):** Follow [.agents/rules/anti-slop-ui.md](.agents/rules/anti-slop-ui.md) Rule 20 (`@tamimalarafat` `DhqerzKh5Qh`). Across dashboards, tables, history, settings, and modals, use the 4 canonical spacing numbers: **`0.5rem` (`8px` / `gap-2`)** inside a group, **`0.75rem` (`12px` / `gap-3`)** between groups, **`1rem` (`16px` / `p-4`)** around card content, and **`1.5rem` (`24px` / `space-y-6`)** before a new section starts. Avoid ad-hoc fractional gaps (`gap-2.5`, `gap-3.5`, `--space-3-5`) in structural layouts.

---

## 7. Knowledge Graph & Architecture Navigation (Graphify)

This project has an automated knowledge graph at `graphify-out/` with god nodes, community structure, and cross-file relationships.

When the user types `/graphify`, use the installed graphify skill or instructions before doing anything else.

**Operational Rules for All AI Agents:**
- When `graphify-out/graph.json` exists, run `graphify query "<question>"` before your first grep, search, or raw source-file read for any codebase or architectural question. Include this rule in every subagent prompt that explores code. Read raw files only for specific lines that the graph or an earlier query already identified.
- Use `graphify path "<A>" "<B>"` for relationship tracing and `graphify explain "<concept>"` for focused concept exploration. These return a scoped subgraph, significantly smaller than `GRAPH_REPORT.md` or raw grep output.
- If `graphify-out/wiki/index.md` exists, use it for broad navigation instead of raw source browsing.
- Read `graphify-out/GRAPH_REPORT.md` only for broad architecture review or when `query`/`path`/`explain` do not surface sufficient context.
- After modifying code files, run `graphify update .` to keep the graph current (deterministic AST extraction, zero API cost).
- A committed `graphify-out/graph.json` is rebuilt whole on every commit/merge via Git hooks; large diffs in pull requests to `graph.json` are expected and should never be flagged as churn.

---

## 8. User-Mandated Agent Guardrails & Invariants

Regardless of execution mode (interactive, auto, or background subagents), all AI agents must strictly adhere to the following operational boundaries:

1. **Explicit Permission / Plan-First Execution:** Never create, edit, or execute tasks without prior plan presentation and explicit user approval ("Go" or "OK"). Auto mode does not bypass consent.
2. **Zero Git Commands:** All Git/GitHub operations (`git add`, `git commit`, `git push`, etc.) are strictly human-operated. No agent is permitted to run Git commands.
3. **Outbound Network & Egress Block:** Outbound shell commands (`curl`, `wget`, `nc`, `ssh`, etc.) are blocked to prevent external communication without explicit approval.
4. **Package Installation & Hardhat Guard:** Package installations (`npm install`, `pnpm add`, `pip install`) and `hardhat` commands require prior user approval.
5. **Docker Execution Block:** Container execution (`docker`, `docker-compose`, `podman`) is strictly blocked.
6. **Database Protection:** Never run delete or drop operations (`deleteMany`, `deleteOne`, `dropDatabase`, `dropCollection`, `TRUNCATE`, `DROP TABLE`).
7. **Zero File Deletions:** Never delete any file or directory (`rm`, `rmdir`, `unlink`).
8. **Strict Workspace Boundary:** Confine all actions strictly within the project folder. Never access or modify files outside the repository.
9. **Programmatic Enforcement & Audit Logging:** All write, edit, and execution actions are actively gated by `.agents/scripts/critical-section-guard.js`. Any violation is automatically aborted and logged to `.agents/logs/guardrail-audit.log`.
10. **Atomic Small PR Workflow (No Mega-PRs):** Follow [.agents/rules/pr-workflow.md](.agents/rules/pr-workflow.md). Every task or feature must be broken down into small, isolated, atomic PRs (under 300 lines of functional diff) rather than bulk-merging massive changes at once.

---

## 9. Software Engineering Standards (SOLID, OOP & Clean Modularity)

Every new module, service, driver, and React component must adhere to these design principles:

- **Single Responsibility (SRP):** Keep Express routes (`routes/*`) limited to middleware & request wiring, controllers (`controllers/*`) to request/response orchestration, services (`services/*`) to domain logic, and utilities (`utils/*`) as pure leaf helpers (`no-circular-dependencies.md`).
- **Open/Closed (OCP):** Extend variants via lookup tables, policy maps, and composable React primitives (`Button`, `Field`, `PublicPageLayout`, `ChartCard`) instead of branching `if/else` chains.
- **Liskov Substitution (LSP):** Keep service adapters (notification channels, telemetry ingestors, storage codecs) drop-in compatible with explicit input/output contracts and `AppError`/`ApiError` failures.
- **Interface Segregation (ISP):** Expose focused context hooks (`useAuth`, `useDevices`, `useLiveData`, `useTheme`) and narrow helper APIs rather than bloated god props.
- **Dependency Inversion (DIP):** Depend on abstractions/configuration contracts rather than hardcoding concrete transports; `utils/*` must never import from `pages/*`, `components/*`, or `context/*`.
- **OOP & State Encapsulation:** Classes and stateful modules (e.g., `AppError`, `ApiError`, `GPSKalmanFilter`, `KinematicFallDetector`, `BiometricAnalyzer`, hardware drivers) must encapsulate internal state invariants behind explicit methods and validate inputs at boundaries.

---

## 10. Accessibility (WCAG 2.1 AA) & Production-Readiness Standards

- **Accessibility (WCAG 2.1 AA):**
  - Full keyboard operability (`Tab`, `Enter`, `Space`, `Escape` for modals/popovers) with visible focus rings (`focus-visible:ring-2`).
  - Proper landmarks, heading order (`h1` → `h2` → `h3`), `aria-pressed`, `aria-expanded`, `role="dialog"`, `role="tablist"`, and descriptive labels/alt text.
  - Matte OKLCH contrast (`>= 4.5:1` for body text, `>= 3:1` for large text and interactive controls) verified across Light, Dark, and System themes and `390x844` / `1440x900` viewports with zero horizontal overflow.
  - Automated validation via `@axe-core/playwright` (`frontend/e2e/accessibility.spec.js`).
- **Production Readiness:**
  - Validated environment variables via `backend/config/env.js` (never hardcode secrets or URLs).
  - Fail-closed audit logging (`AUDIT_FAILURE` HTTP 500), cryptographic Ed25519 device verification, rate limiters intact, and redacted structured logging.
  - Zero `rgba()` / `hsla()` / unscoped hex regressions in `frontend/src`, zero `dependency-cruiser` cycles, and passing tier builds/tests before merge (`./scripts/check-all.sh`).

---

## 11. 5-Role Agent Pipeline & Tool Configuration (Design to Deployment)

All multi-step work routes cleanly across 5 operational roles using the repository's configured skills and MCP servers:

| Role | Ownership & Scope | Primary Skills & Rules | Connected MCP Tools | Verification Gate |
| :--- | :--- | :--- | :--- | :--- |
| **1. UI/UX & Accessibility Designer** | Design tokens, 60-30-10 OKLCH balance, layout hierarchy, Figma/Mobbin specs, WCAG AA | `ponytail`, `impeccable`, `ux-heuristics`, `design-everyday-things`, `refactoring-ui`, `web-typography`, `figma-designer`, `color-standards.md`, `anti-slop-ui.md` | `figma_figma`, `mobbin_mobbin`, `21st`, `paper`, `stitch` | 0 contrast/overflow defects; Light/Dark/System parity |
| **2. Frontend & Mobile Engineer** | `frontend/src/*`, `mobile/src/*`, local SQLite buffer, BLE pairing, responsive UI | `ponytail`, `karpathy-simplicity`, `modern-web-guidance`, `matt-pocock-ts`, `no-circular-dependencies.md` | `context7_context7`, `playwright` | `vitest run`, `vite build`, OKLCH grep, `mobile` syntax & `node --test` |
| **3. Backend, Polyglot & Hardware Architect** | `backend/*`, `services/*` (Go/Rust/Py), `hardware/*`, RBAC, Ed25519, fail-closed `AuditLog` | `harvey`, `compound-engineering`, `anthropic-patterns`, `security-audit` | `context7_context7` | `jest`, `go vet`/`go test`, `cargo test`/`clippy`, `unittest`, `compileall` |
| **4. QA, Security & Verification Sentinel** | `frontend/e2e/*`, `frontend/test/*`, `backend/tests/*`, `dependency-cruiser`, security triage | `playwright`, `security-audit`, `superpowers`, `pre-deployment-security.md`, `ralph-loop.md` | `playwright` | 0 failed specs, 0 circular deps, 0 critical security issues |
| **5. Deployment & DevOps Engineer** | `.github/workflows/*`, `vercel.json`, `docker-compose.yml`, `ecosystem.config.cjs`, runbooks | `pre-deployment-security.md`, `pr-workflow.md`, `docs/DEPLOYMENT_RUNBOOK.md` | `GitKraken` | Valid workflow YAML, CI all-green, secrets & branch protection verified |

---

## 12. Persistent Context & Reference Files

- `MEMORIES.md` — Persistent workspace context, branch/privacy setup, and verified platform caveats.
- `DECISIONS.md` — Technical decision log (ADRs + UI/CI iteration records).
- `WORKFLOWS.md` — Development, testing, debugging, and deployment workflows.
- `references/` — Verified technical reference index and domain checklists (`architecture-and-api.md`, `ui-accessibility-oklch.md`, `security-and-deployment.md`).

