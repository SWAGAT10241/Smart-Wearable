# TrailGuard / SWAAS — Feature Development Guide

**Core Rules:** [AGENTS.md](../AGENTS.md) · [CONTRIBUTING.md](../CONTRIBUTING.md) · [PR Workflow](../.agents/rules/pr-workflow.md) · [Acyclic Graph Rule](../.agents/rules/no-circular-dependencies.md)

---

## 1. Before Starting Any Feature

1. **Identify Tier & Ownership:** Check the 6-persona boundaries in [AGENTS.md](../AGENTS.md):
   - Security & Cryptography (`backend/middleware/deviceAuthMiddleware.js`, `authMiddleware.js`, `AuditLog.js`, `logger.js`)
   - Cloud Backend & Realtime (`backend/routes/*`, `controllers/*`, `services/*`, `realtime/*`, `models/*`)
   - Mobile & Edge Risk Engine (`mobile/src/*`)
   - Hardware & Firmware (`hardware/*`)
   - Rescue Web & Frontend (`frontend/src/*`, `frontend/vite.config.js`)
   - QA & CI/CD (`.github/workflows/*`, `backend/tests/*`, `frontend/test/*`)
2. **Navigate via Knowledge Graph First:** Use `graphify query "<topic>"` or browse [graphify-out/wiki/index.md](../graphify-out/wiki/index.md) before broad raw file scans.
3. **Keep PRs Atomic:** Follow [.agents/rules/pr-workflow.md](../.agents/rules/pr-workflow.md) — keep functional diffs scoped and under **300 lines** per PR.

---

## 2. Mandatory Architectural Invariants

Every change must preserve these 7 invariants from [AGENTS.md](../AGENTS.md):

1. **Local-First Privacy:** Do not add automatic cloud streaming of continuous background vitals/location telemetry.
2. **Emergency-Bounded Sharing:** Cloud historical emergency queries must stay within the **6-hour** pre-incident window and max **100 readings per sensor**.
3. **Fail-Closed Audit Logging:** Protected health/location reads (`GET /api/emergency/sessions/:sessionId/historical`) must persist an `AuditLog` entry **before** querying data; throw `AUDIT_FAILURE` (500) on failure.
4. **Cryptographic Device Auth:** Never trust client-supplied `deviceId`/`userId` without ownership checks or Ed25519 signature verification.
5. **Ephemeral TTL Retention:** Preserve MongoDB TTL indexes on `WebSocketTicket` (60s), `DeviceAuthNonce`, and `EmergencySession` (48h `expiresAt`).
6. **Session-Scoped Real-Time Delivery:** Never broadcast emergency or telemetry payloads globally; scope telemetry to owner `userId` and emergency events to authorized `sessionId` / feed subscribers.
7. **Redacted Logging:** Always route logs through [backend/utils/logger.js](../backend/utils/logger.js) so vitals, GPS coordinates, tokens, tickets, and signatures are redacted.

---

## 3. Code Style & UI Standards

### Naming Conventions
- React components: `PascalCase` (`StatCard.jsx`, `LineTrace.jsx`)
- Hooks: `camelCase` with `use` prefix (`useDashboardData.js`)
- Backend controllers/services/routes: `camelCase` (`emergencySessionController.js`, `emergencyRoutes.js`)
- Constants/enums: `UPPER_SNAKE_CASE` (`AUDIT_FAILURE`)
- Errors: `AppError` (backend), `ApiError` (frontend/mobile)

### Frontend UI & Color Rules
- Follow [.agents/rules/anti-slop-ui.md](../.agents/rules/anti-slop-ui.md) and [DESIGN.md](../DESIGN.md).
- Follow [.agents/rules/color-standards.md](../.agents/rules/color-standards.md): use `oklch(...)` tokens (and 6-digit hex only for solid root canvases); avoid `hsl()`, `hsla()`, and raw legacy `rgb()`.

---

## 4. Dependency Boundary Enforcement

TrailGuard enforces a strict acyclic, tier-isolated dependency graph via [.dependency-cruiser.cjs](../.dependency-cruiser.cjs):
- No circular imports (`no-circular`).
- Zero cross-tier imports between `frontend/src`, `backend`, `mobile/src`, and `hardware`.
- `backend/models/*` cannot import from `routes`, `controllers`, or `middleware`.
- `backend/services/*` cannot import from `routes` or `controllers`.

Verify locally before opening a PR:
```bash
npx --yes dependency-cruiser@18.8.0 --config .dependency-cruiser.cjs backend/server.js frontend/src mobile/src
```

---

## 5. Pre-Merge Verification Checklist

- [ ] Relevant tier tests pass (see [TESTING_AND_QA.md](TESTING_AND_QA.md) or run `bash scripts/check-all.sh`).
- [ ] `dependency-cruiser` passes with 0 errors.
- [ ] [Pre-deployment security checklist](../.agents/rules/pre-deployment-security.md) reviewed for any auth, route, or secret changes.
- [ ] Knowledge graph updated (`graphify update .`) if code structure changed.
