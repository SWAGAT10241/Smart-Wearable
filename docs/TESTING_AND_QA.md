# TrailGuard / SWAAS — Testing & QA Guide

**CI Workflows:** [.github/workflows/ci.yml](../.github/workflows/ci.yml) · [.github/workflows/security.yml](../.github/workflows/security.yml)  
**Test Runner Script:** [scripts/check-all.sh](../scripts/check-all.sh)

---

## 1. Quick All-Tier Verification

Run all 6 tier verification checks from the repository root:
```bash
bash scripts/check-all.sh
```
This executes:
1. Backend syntax & Jest suite (`cd backend && node --check server.js && ./node_modules/.bin/jest --runInBand`)
2. Frontend OKLCH token scan, ESLint (`eslint src`), TypeScript/JSConfig typecheck, Vitest (`vitest run`), Vite production build (`vite build`), and Playwright test discovery
3. Mobile syntax & unit tests (`cd mobile && node scripts/check-syntax.js && node --test tests/*.test.js`)
4. Hardware Python syntax check (`python3 -m compileall -q hardware`)
5. Python analytics syntax & unit tests (`cd services/analytics-py && python3 -m compileall -q analytics tests && python3 -m unittest discover -s tests -v`)
6. Architecture & circular-dependency check (`depcruise backend/server.js frontend/src mobile/src --config .dependency-cruiser.cjs`)

---

## 2. Per-Tier Test & Build Commands

### Backend (`backend/`)
- **Full suite:** `cd backend && pnpm test` (runs `jest --runInBand` across `backend/tests/*.test.js`).
- **Syntax check:** `cd backend && node --check server.js`
- **Targeted Security & Realtime suites (per [AGENTS.md](../AGENTS.md)):**
  ```bash
  cd backend
  ./node_modules/.bin/jest tests/securityHardening.test.js tests/deviceAuth.test.js
  ./node_modules/.bin/jest tests/socketManager.test.js tests/emergencyModels.test.js tests/webSocketTicketService.test.js tests/phase1Integration.test.js
  ```
- **Available test suites in `backend/tests/` (20 suites):** `auth`, `concurrencyGuard`, `deviceAuth`, `deviceProvisioning`, `emergencyModels`, `emergencySessionApi`, `googleOneTapService`, `historyRequest`, `injectionGuard`, `nativeCryptoService`, `outboxEventService`, `phase1Integration`, `rateLimiter`, `redisPubSub`, `resilienceHardening`, `sanitizeEmail`, `securityHardening`, `server`, `socketManager`, `webSocketTicketService`.

### Frontend (`frontend/`)
- **OKLCH & Lint/Type checks:** `cd frontend && pnpm run lint && pnpm run typecheck`
- **Unit/Component tests:** `cd frontend && pnpm run test:run` (`vitest run` — 24 suites, 87 tests)
- **Production build check:** `cd frontend && pnpm run build` (`vite build`)
- **Playwright E2E & Accessibility (`@axe-core/playwright`):** `cd frontend && pnpm run test:e2e`

### Mobile (`mobile/`)
- **Syntax check:** `cd mobile && pnpm run check:syntax` (`node scripts/check-syntax.js`)
- **Unit tests:** `cd mobile && pnpm test` (`node --test tests/*.test.js`)
- **Expo diagnostics:** `cd mobile && pnpm run doctor` (`npx expo-doctor`)

### Hardware (`hardware/`)
- **Python driver compilation:** `python3 -m compileall -q hardware`
- **ESP-IDF firmware build (requires ESP-IDF 5.3+):**
  ```bash
  cd hardware/firmware
  idf.py set-target esp32s3
  idf.py build
  ```

### Architecture Boundary Check
```bash
npx --yes dependency-cruiser@18.8.0 --config .dependency-cruiser.cjs backend/server.js frontend/src mobile/src
```

### Load & Stress Testing (`scripts/`)
Uses `k6` from `backend/`:
- `cd backend && pnpm run test:load` (`../scripts/load-test-k6.js`)
- `cd backend && pnpm run test:max` (`../scripts/max-stress-k6.js`)

---

## 3. GitHub Actions CI & Security Pipelines

| Workflow | File | What It Enforces |
| :--- | :--- | :--- |
| **Smart-Wearable CI** | [.github/workflows/ci.yml](../.github/workflows/ci.yml) | 10 SHA-pinned jobs across `[main, SWAAS, TrailGuard]`: `architecture` (`dependency-cruiser`), `backend` (`node --check` + Jest), `frontend` (OKLCH scan, ESLint, `tsc`, Vitest, Vite build), `frontend-e2e` (Playwright Chromium/WebKit WCAG & E2E), `hardware` (Python + ESP-IDF 5.3.2), `mobile` (`check-syntax.js`, `pnpm test`, `expo-doctor`, export), `gateway-go`, `container-images` (`docker compose build`), `crypto-rust`, and `analytics-py` |
| **Security Checks** | [.github/workflows/security.yml](../.github/workflows/security.yml) | Gitleaks secret/credential leak scan + `pnpm audit --prod --audit-level=high` across tiers |
| **CodeQL** | [.github/workflows/codeql.yml](../.github/workflows/codeql.yml) | Static security analysis |
| **Dependency Review** | [.github/workflows/dependency-review.yml](../.github/workflows/dependency-review.yml) | PR dependency vulnerability review |
| **Wiki Sync** | [.github/workflows/wiki-sync.yml](../.github/workflows/wiki-sync.yml) | Automated documentation/wiki synchronization |
