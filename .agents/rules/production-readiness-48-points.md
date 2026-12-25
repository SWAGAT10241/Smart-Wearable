# 48-Point Production Readiness Checklist (Persistent Agent Rule)

Every AI agent and developer working on **TrailGuard / SWAAS** must keep these 48 production-readiness controls intact and never regress them. When introducing a new route, component, service, or deployment change, verify every applicable item below.

> **Source Audit:** Consolidated from the two production-readiness checklists audited against `SWAAS` on `2026-12-25`.
> **Legend:** `✅ Implemented` · `⚠️ Partial / Optional Enhancement` · `❌ Pending (Requires Package or Wiring)` · `➖ Infra / N/A`

---

## Mandatory Enforcement Rules for All Agents

1. **Never regress any `✅` control** (e.g., never remove `AbortController` timeouts, `CircuitBreaker`, `latencyMetrics`, `rateLimiter`, `loading="lazy"` on non-LCP images, `ToastContext`, `useDebounce`, `aria-invalid`, or `/sw.js` `must-revalidate` cache headers).
2. **One atomic PR per feature:** Track enhancements and pending items as small, reviewable PRs (<300 functional lines) targeting `SWAAS`.
3. **Never add heavy external packages without explicit user approval.** Prefer zero-dependency native Node/React solutions first (e.g., `backend/utils/totp.js`, `backend/utils/circuitBreaker.js`, `backend/middleware/responseCache.js`, `backend/middleware/latencyMetrics.js`).
4. **Update this checklist** whenever a `⚠️` or `❌` item is completed.

---

## Part 1 — 32 Core Production Controls

| # | Control | Status | TrailGuard Implementation / Next Step |
| :-: | :--- | :---: | :--- |
| 1 | Response caching (Redis-compatible) | ✅ | `backend/middleware/responseCache.js` (bounded TTL memory fallback + `{ get, set }` Redis adapter; `backend/realtime/redisPubSub.js` for WS). Attach to public/read-heavy GET routes with safe `keyFn`. |
| 2 | Debounce search inputs | ✅ | `frontend/src/hooks/useDebounce.js` wired into `SearchModal.jsx` (150ms). |
| 3 | Lazy-load non-LCP images | ✅ | `Landing.jsx` below-the-fold (`loading="lazy"`, `fetchPriority="low"`), `NotFound.jsx` (`loading="lazy"`, `decoding="async"`). Keep LCP hero image eager/high priority. |
| 4 | WebP optimized photos | ✅ | `sar-helicopter.webp`, `ghost-404.webp`, `login-background.webp` under `frontend/src/assets/images/`. |
| 5 | Paginate API results | ⚠️ | `.limit()` caps (`20`, `100`, `200`) exist; add cursor pagination for unbounded feeds when needed. |
| 6 | Avoid N+1 queries | ✅ | Batched `Promise.all` reads in `backend/services/emergencySessionService.js`. |
| 7 | Brotli / Gzip compression | ✅ | Automatic Brotli on Vercel Edge CDN; `gzip on` (level 6) in `frontend/nginx.conf`. |
| 8 | Skeleton loaders | ✅ | `frontend/src/components/common/Skeleton.jsx`. |
| 9 | Optimistic UI | ⚠️ | Used on Undo-backed flows; expand selectively to safe non-critical actions. |
| 10 | Prevent layout shifts (CLS) | ✅ | Explicit image dimensions (`width`/`height`) and skeleton placeholders. |
| 11 | Responsive layouts | ✅ | Verified across `390px` mobile to `1440px+` desktop. |
| 12 | Proper empty states | ✅ | Dashboard, `NotificationBell`, History, and Rescue Queue. |
| 13 | Smooth page transitions | ✅ | Native `viewTransition` links + View Transitions theme toggle + `motion-reduce` compliance. |
| 14 | Adaptive password hashing | ✅ | `bcrypt` (`^6.0.0`). Optional future upgrade: `Argon2id`. |
| 15 | Keep API keys on server | ✅ | `backend/config/env.js` + `.gitleaks.toml` + `security.yml`. |
| 16 | Implement RBAC | ✅ | `backend/config/permissions.js` + citizen/responder/coordinator/admin matrix. |
| 17 | Prevent injection | ✅ | MongoDB + strict ObjectId / allowlist validation. |
| 18 | Rate limiting | ✅ | `backend/middleware/rateLimiter.js` (`authLimiter`, `apiLimiter`, `deviceLimiter`, `telemetryLimiter`). |
| 19 | Secure cookies | ➖ | App uses JWT Bearer auth (not cookie sessions). |
| 20 | Horizontal scaling | ✅ | Stateless API + `backend/realtime/redisPubSub.js` cross-instance WS bridge. |
| 21 | Heavy work via job queue | ✅ | `backend/services/outboxEventService.js` (idempotent envelopes + retry backoff). |
| 22 | Keep servers stateless | ✅ | Stateless JWT + MongoDB + optional Redis. |
| 23 | Load balancing | ➖ | Managed at cloud/infra layer (Vercel / reverse proxy). |
| 24 | Circuit breakers | ✅ | `backend/utils/circuitBreaker.js` (`CLOSED`/`OPEN`/`HALF_OPEN`, HTTP `503 CIRCUIT_OPEN`). |
| 25 | Idempotency keys | ✅ | Outbox event envelopes + `DeviceAuthNonce` replay guard. |
| 26 | Automated backups | ➖ | Configure in MongoDB Atlas Cloud Backup dashboard. |
| 27 | Structured redacted logging | ✅ | `backend/utils/logger.js` (single-line JSON, PII/secret redaction). |
| 28 | OpenTelemetry tracing | ✅ | `backend/config/tracing.js` opt-in adapter (no-op without `OTEL_EXPORTER_OTLP_ENDPOINT`), wired into `server.js` startup & graceful shutdown. |
| 29 | API timeouts | ✅ | `frontend/src/lib/apiClient.js` (`AbortController`, `12000ms` default + retries). |
| 30 | Integration tests | ✅ | Backend Jest, Frontend Vitest (`30 suites`), Playwright E2E + axe-core. |
| 31 | Automated rollbacks | ➖ | Managed by Vercel / deployment platform. |
| 32 | Monitor p95 API latency | ✅ | `backend/middleware/latencyMetrics.js` exposed on `GET /api/health` (`p50Ms`/`p95Ms`/`p99Ms`). |

---

## Part 2 — 16 Extended Production Controls

| # | Control | Status | TrailGuard Implementation / Next Step |
| :-: | :--- | :---: | :--- |
| 1 | CDN & edge caching | ✅ | Vercel Edge CDN + `immutable` `/assets/*` + `must-revalidate` on `/index.html`, `/sw.js`, `/manifest.webmanifest` (`vercel.json`, `frontend/vercel.json`, `frontend/nginx.conf`). |
| 2 | Database indexes | ✅ | 17 compound & TTL indexes in `backend/models/`. |
| 3 | Code splitting by page | ✅ | `React.lazy()` on all 18 route pages + `FallAlertModal` in `frontend/src/App.jsx`. |
| 4 | Connection pooling | ✅ | `backend/config/db.js` explicit `maxPoolSize`, `minPoolSize`, `maxIdleTimeMS`, `serverSelectionTimeoutMS`, `socketTimeoutMS`. |
| 5 | Dark mode | ✅ | `ThemeContext` (Light / Dark / System) + strict OKLCH tokens. |
| 6 | Global toast messages | ✅ | `frontend/src/context/ToastContext.jsx` (OKLCH, `role="status"`/`role="alert"`, optional Undo action). |
| 7 | Clear accessible form errors | ✅ | `frontend/src/components/auth/Field.jsx` & `PhoneField.jsx` (`error`, `aria-invalid`, `aria-describedby`, `role="alert"`). |
| 8 | Undo button | ✅ | `Settings`, `History`, `FallAlertModal`, `DeviceCard`, `TrailReadinessStrip`, and `ToastContext`. |
| 9 | Two-factor login (2FA) | ⚠️ | Crypto core complete: `backend/utils/totp.js` (RFC 6238, `timingSafeEqual`, `otpauth://`). Remaining: wire `User` model + `/api/auth/2fa/*` endpoints + UI enrollment modal. |
| 10 | Row-level security equivalent | ✅ | MongoDB RBAC + strict `userId`/`sessionId` ownership scoping + fail-closed `AuditLog`. |
| 11 | Verify webhook signatures | ➖ | No incoming payment/3rd-party webhooks yet. Device ingestion already enforces Ed25519 + `timingSafeEqual`. |
| 12 | Keep dependencies updated | ✅ | `.github/dependabot.yml`, `dependency-review.yml`, `codeql.yml`, `security.yml`, `plist >= 5.0.1`, `pnpm@12.21.0`. |
| 13 | Error tracking (Sentry) | ✅ | `backend/config/sentry.js` privacy-safe opt-in adapter (no-op without `SENTRY_DSN`, `sendDefaultPii: false`, header/PII scrubber), wired into `server.js` & `errorHandler.js`. |
| 14 | Feature flags | ✅ | `backend/config/features.js` (env-driven, fail-closed for unknown flags) exposed on `GET /api/health`. |
| 15 | Health checks | ✅ | `GET /api/health`, `GET /livez`, `GET /readyz`. |
| 16 | Staging / preview site | ✅ | Automatic Vercel Preview deployments on every PR. |

---

## Bonus Mobile Control

- **Web PWA Auto-Update Banner:** `✅` `frontend/src/components/common/PwaUpdateBanner.jsx` + `injectSwBuildVersion()` in `frontend/vite.config.js` (`controllerchange`-gated reload).
- **Mobile OTA Updates (`expo-updates`):** `✅` `mobile/app.json` (`runtimeVersion` policy `appVersion`, `updates` block) and `mobile/eas.json` (`channel`: `development`/`preview`/`production`) configured. Run `npx expo install expo-updates` in `mobile/` when ready to enable native OTA builds.
