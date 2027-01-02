# Production Readiness Checklist (Persistent Agent Rule — 186 Controls Total)

Every AI agent and developer working on **TrailGuard / SWAAS** must keep these production-readiness controls (Parts 1–8: **186 total** = 32 + 16 + 30 + 30 + 28 + 28 + 12 + 10 from `@samajhgaya.tech`) intact and never regress them. When introducing a new route, component, service, or deployment change, verify every applicable item below.

> **Source Audit:** Consolidated and verified against all 8 `@samajhgaya.tech` production-readiness reels (`DhVvJr-RRra`, `DhXLoaKxlLA`, `DhYU5dTRw6N`, `Dha6RFbxOyD`, `Dhdg3RNx46G`, `DhgO569xS4_`, `DhiudZFxte2`, `DhmoudOR4-e`) plus cross-stack resilience/UI reels (`Dhi-p3UxtaT`, `Dg82jrFMPNV`, `Dhhvf5OPSLj`, `DhjcrqBgggr`, `DgzvNDeG7qa`, `DhkseMYIz3m`) and audited against `SWAAS` (`2026-12-31`).
> **Legend:** `✅ Implemented` · `⚠️ Partial / Optional Enhancement` · `❌ Pending (Requires Package or Wiring)` · `➖ Infra / N/A`

---

## Mandatory Enforcement Rules for All Agents

1. **Never regress any `✅` control** (e.g., never remove `AbortController` timeouts, `CircuitBreaker`, `latencyMetrics`, `rateLimiter`, `loading="lazy"` on non-LCP images, `ToastContext`, `useDebounce`, `aria-invalid`, or `/sw.js` `must-revalidate` cache headers).
2. **One atomic PR per feature:** Track enhancements and pending items as small, reviewable PRs (<300 functional lines) targeting `SWAAS`.
3. **Never add heavy external packages without explicit user approval.** Prefer zero-dependency native Node/React solutions first (e.g., `backend/utils/totp.js`, `backend/utils/circuitBreaker.js`, `backend/middleware/responseCache.js`, `backend/middleware/latencyMetrics.js`).
4. **Update this checklist** whenever a `⚠️` or `❌` item is completed.

---

## Part 1 — 32 Core Production Controls (`samajhgaya.tech` Reel `DhVvJr-RRra`)

| # | Control | Status | TrailGuard Implementation / Next Step |
| :-: | :--- | :---: | :--- |
| 1 | Response caching (Redis-compatible) | ✅ | `backend/middleware/responseCache.js` (bounded TTL memory fallback + `{ get, set }` Redis adapter; `backend/realtime/redisPubSub.js` for WS). Attach to public/read-heavy GET routes with safe `keyFn`. |
| 2 | Debounce search inputs | ✅ | `frontend/src/hooks/useDebounce.js` wired into `SearchModal.jsx` (150ms). |
| 3 | Lazy-load non-LCP images | ✅ | `Landing.jsx` below-the-fold (`loading="lazy"`, `fetchPriority="low"`), `NotFound.jsx` (`loading="lazy"`, `decoding="async"`). Keep LCP hero image eager/high priority. |
| 4 | WebP optimized photos | ✅ | `sar-helicopter.webp`, `ghost-404.webp`, `login-background.webp` under `frontend/src/assets/images/`. |
| 5 | Paginate API results | ✅ | `.limit()` caps (`20`, `100`, `200`) plus keyset cursor pagination utility (`backend/utils/cursorPagination.js` with `encodeCursor`/`buildCursorFilter`/`formatCursorPage`, tested in `cursorPagination.test.js`). |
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

## Part 2 — 16 Extended Production Controls (`samajhgaya.tech` Reel `DhXLoaKxlLA`)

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
| 9 | Two-factor login (2FA) | ✅ | RFC 6238 `backend/utils/totp.js`, `User` schema fields, `POST /api/auth/2fa/{setup,enable,disable}`, and polished `TwoFactorCard.jsx` in `Settings.jsx` (plus pure-Rust `totp.rs` + C-ABI FFI). |
| 10 | Row-level security equivalent | ✅ | MongoDB RBAC + strict `userId`/`sessionId` ownership scoping + fail-closed `AuditLog`. |
| 11 | Verify webhook signatures | ➖ | No incoming payment/3rd-party webhooks yet. Device ingestion already enforces Ed25519 + `timingSafeEqual`. |
| 12 | Keep dependencies updated | ✅ | `.github/dependabot.yml`, `dependency-review.yml`, `codeql.yml`, `security.yml`, `plist >= 5.0.1`, `pnpm@12.21.0`. |
| 13 | Error tracking (Sentry) | ✅ | `backend/config/sentry.js` privacy-safe opt-in adapter (no-op without `SENTRY_DSN`, `sendDefaultPii: false`, header/PII scrubber), wired into `server.js` & `errorHandler.js`. |
| 14 | Feature flags | ✅ | `backend/config/features.js` (env-driven, fail-closed for unknown flags) exposed on `GET /api/health`. |
| 15 | Health checks | ✅ | `GET /api/health`, `GET /livez`, `GET /readyz`. |
| 16 | Staging / preview site | ✅ | Automatic Vercel Preview deployments on every PR. |

---

## Part 3 — 30 Extended Production Controls (`samajhgaya.tech` Reel `DhYU5dTRw6N`)

| # | Category | Control | Status | TrailGuard Implementation / Next Step |
| :-: | :--- | :--- | :---: | :--- |
| 1 | ⚡ Fast | Browser caching | ✅ | `immutable` `/assets/*` + `must-revalidate` on `/index.html`, `/sw.js`, `/manifest.webmanifest` (`vercel.json`, `nginx.conf`) + `Cache-Control: no-store` on health/livez/readyz & `max-age=60` on `/api/auth/google/config`. |
| 2 | ⚡ Fast | Parallel API calls | ✅ | `Promise.all` / `Promise.allSettled` in `useDashboardData.js` and `useTelemetryHistory.js` (and `emergencySessionService.js`). |
| 3 | ⚡ Fast | Virtual scrolling for lists | ⚠️ | Lists use pagination (`10/20/50`) and `.limit()` caps (`20/100/200`); add virtual scrolling only if a single view renders 500+ rows. |
| 4 | ⚡ Fast | Prevent duplicate API requests | ✅ | In-flight `GET` request deduplication map (`inFlightGetRequests`) in `frontend/src/lib/apiClient.js` + `requestIdRef` stale-response drop in `useTelemetryHistory.js` (tested in `apiClientResilience.test.js`). |
| 5 | ✨ Looks Good | Error states with retry | ✅ | Non-silent error banners + `Retry` buttons in `Dashboard.jsx`, `History.jsx`, and `ErrorBoundary.jsx`. |
| 6 | ✨ Looks Good | Feedback on button clicks | ✅ | `disabled`/busy labels, `ToastContext`, copy `Copied` states, and Undo banners across `Settings`, `History`, `LiveLocationCard`, and `TwoFactorCard`. |
| 7 | ✨ Looks Good | Shared design tokens | ✅ | Strict OKLCH CSS custom properties in `frontend/src/index.css` enforced by CI grep check. |
| 8 | ✨ Looks Good | Color contrast (WCAG AA) | ✅ | Light/Dark contrast tokens verified by Playwright `@axe-core/playwright` E2E (`frontend-e2e`). |
| 9 | ✨ Looks Good | Keyboard navigation | ✅ | `Tab`, `Enter`, `Escape` modal close, `⌘K` search, `aria-pressed`, and `focus-visible:ring-2` across controls. |
| 10 | ✨ Looks Good | Respect reduced motion | ✅ | `@media (prefers-reduced-motion: reduce)` in `frontend/src/index.css` + `motion-reduce:animate-none` classes. |
| 11 | ✨ Looks Good | Keep scroll position | ✅ | `frontend/src/components/common/ScrollManager.jsx` mounted in `App.jsx` preserves `window.scrollY` per route and restores on `POP` navigation while honoring hash links. |
| 12 | 🔒 Secure | CSRF protection | ➖ | Primary auth uses `Authorization: Bearer` JWT headers (not cookie-based sessions). Re-add CSRF tokens if moving to cookies. |
| 13 | 🔒 Secure | CSP headers | ✅ | `helmet()` in `backend/app.js` + security headers in `vercel.json`/`nginx.conf` (tested in `frontend/test/securityHeaders.test.js`). |
| 14 | 🔒 Secure | Validate inputs on server | ✅ | Strict boundary checks and allowlists across controllers, services, and `deviceAuthMiddleware.js`. |
| 15 | 🔒 Secure | Rotate refresh tokens | ✅ | Zero-dependency `backend/models/RefreshToken.js` (SHA-256 `tokenHash`, `familyId`, TTL index) + `backend/services/refreshTokenService.js` (atomic rotation + replay reuse-detection revoking token family; tested in `refreshTokenService.test.js`). |
| 16 | 🔒 Secure | Check upload type and size | ➖ | No user file upload endpoints currently exposed in backend. |
| 17 | 🔒 Secure | Single-use reset links | ➖ | No password-reset email link endpoint implemented yet (WebSocket tickets & pairing challenges are already single-use + TTL). |
| 18 | 🔒 Secure | Force HTTPS everywhere | ✅ | `helmet()` HSTS header + HTTPS enforced at Vercel Edge CDN / reverse proxy. |
| 19 | 📈 Scalable | Autoscaling | ➖ | Infra-level (configure HPA / cloud autoscaler when deployed to K8s/PaaS). |
| 20 | 📈 Scalable | Database read replicas | ➖ | Infra-level (MongoDB Atlas read replicas when traffic requires). |
| 21 | 📈 Scalable | Retry with exponential backoff | ✅ | `outboxEventService.js` retry backoff + `apiClient.js` GET retry delays (`DEFAULT_GET_RETRY_DELAYS_MS`). |
| 22 | 📈 Scalable | Object storage for files | ➖ | No binary/user-upload storage needed yet; static WebP assets served via CDN. |
| 23 | 📈 Scalable | Partition big tables | ➖ | Ephemeral TTL indexes (`48h` sessions, `60s` WS tickets, nonce TTL) prevent unbounded collection growth. |
| 24 | 📈 Scalable | Backpressure | ✅ | `rateLimiter.js`, `.limit()` caps, and `maxQueueSize` backpressure guard (`BACKPRESSURE_LIMIT`) in `OutboxRelay` (`backend/services/outboxEventService.js`). |
| 25 | 🛟 Reliable | Graceful shutdown | ✅ | `gracefulShutdown` on `SIGINT`, `SIGTERM`, `SIGUSR2`, and `uncaughtException` in `backend/server.js` (closes tracing/HTTP/DB cleanly). |
| 26 | 🛟 Reliable | React error boundaries | ✅ | `frontend/src/components/common/ErrorBoundary.jsx` wraps the app in `App.jsx`. |
| 27 | 🛟 Reliable | Dead-letter queue (DLQ) | ✅ | `OutboxRelay` (`backend/services/outboxEventService.js`) captures permanently failed events into `deadLetters` (`listDeadLetters()`) and invokes optional `onDeadLetter` callback. |
| 28 | 🛟 Reliable | Uptime alerts | ➖ | External monitoring (e.g., UptimeRobot/BetterStack pointed at `/livez` & `/readyz`). |
| 29 | 🛟 Reliable | Version database migrations | ➖ | Schema-flexible MongoDB with Mongoose models; add `migrate-mongo` only if running breaking backfills. |
| 30 | 🛟 Reliable | Load test app | ✅ | Zero-dependency HTTP smoke load test script `backend/scripts/loadTest.js` (configurable `BASE_URL`, `PATH_TARGET`, `CONCURRENCY`, `TOTAL_REQUESTS`; reports RPS, error rate, `p50Ms`/`p95Ms`/`p99Ms`). |

---

## Part 4 — 30 Extended Production Controls (`samajhgaya.tech` Reel `Dha6RFbxOyD`)

| # | Category | Control | Status | TrailGuard Implementation / Next Step |
| :-: | :--- | :--- | :---: | :--- |
| 1 | 🔒 Secure | Add a firewall (WAF) | ➖ | Edge/infra layer (Vercel Firewall / Cloudflare WAF in front of API & web). |
| 2 | 🔒 Secure | Add DDoS protection | ➖ | Edge/infra layer (Vercel Edge / Cloudflare DDoS protection) + app-level `rateLimiter.js`. |
| 3 | 🔒 Secure | Block SSRF in link requests | ➖ | No user-supplied URL fetch endpoints yet. If added, enforce allowlist + private/loopback IP blocking (`127.0.0.0/8`, `10.0.0.0/8`, `169.254.169.254`). |
| 4 | 🔒 Secure | Encrypt sensitive data fields | ✅ | `backend/utils/fieldEncryption.js` (`enc:v2:`/`enc:v1:` AES-256-GCM + key rotation) is wired into `backend/services/authService.js` (`registerUser`, `completeProfile`, `serializeAuthUser`, `getCurrentUser`) when `FIELD_ENCRYPTION_KEY` is configured (`authFieldEncryption.test.js`). |
| 5 | 🔒 Secure | Use mTLS between services | ➖ | Single backend service today (Postgres uses `rejectUnauthorized` TLS in `backend/config/postgres.js`); adopt mTLS when splitting microservices. |
| 6 | 🔒 Secure | Use signed URLs that expire | ➖ | No S3/object-storage file downloads yet. Note: WebSocket tickets (`60s` TTL) and pairing challenges already expire and are single-use. |
| 7 | 🔒 Secure | Give every login error one text | ✅ | `backend/services/authService.js` (`loginUser`) returns uniform `"Invalid email or password"` (`401 INVALID_CREDENTIALS`) for missing input, unknown user, and wrong password. |
| 8 | 🔒 Secure | Show all logged-in devices | ✅ | `ActiveSessionsCard.jsx` (`GET /api/auth/sessions`, `DELETE /api/auth/sessions/:familyId` via `refreshTokenService.js`) is wired in `Settings.jsx` and tested in `activeSessionsCard.test.jsx`. |
| 9 | 🔒 Secure | Put an access gateway on admin | ⚠️ | RBAC + `adminLimiter` (50/15min) enforced in backend; add edge access gateway (e.g. Cloudflare Access / VPN / IP allowlist) in production. |
| 10 | 🔒 Secure | Restrict outgoing traffic | ➖ | Infra/egress layer (firewall/security-group allowlist for Atlas, OAuth, Sentry, OTLP endpoints). |
| 11 | 🔒 Secure | Keep a tamper-proof audit log | ⚠️ | `backend/utils/auditHashChain.js` (SHA-256 `prevHash`/`entryHash` + `verifyAuditChain`, tested in `auditHashChain.test.js`) is ready; wire into protected `backend/models/AuditLog.js` manually (hook-protected audit schema). |
| 12 | 🛟 Reliable | Run app in many regions | ➖ | Infra-level (add multi-region deployment once traffic/SLA requires it). |
| 13 | 🛟 Reliable | Set a limit for each customer | ✅ | `customerKeyGenerator` (`user:<id>` with IPv6-safe `ipKeyGenerator` fallback) wired into `deviceLimiter`, `adminLimiter`, and `queryLimiter` in `backend/middleware/rateLimiter.js` (tested in `rateLimiter.test.js`). |
| 14 | 🛟 Reliable | Prevent cache stampedes | ✅ | Single-flight in-flight key coalescing (`X-Cache: COALESCED` + fail-open timeout/error cleanup) and negative-only TTL jitter (`computeJitteredTtlMs`) in `backend/middleware/responseCache.js` (tested in `responseCache.test.js`). |
| 15 | 🛟 Reliable | Give background jobs a priority | ✅ | Priority lanes (`critical` > `high` > `normal` > `low`, auto-inferred for SOS/fall/emergency vs telemetry/vitals, with FIFO tie-breaking) implemented in `OutboxRelay` (`backend/services/outboxEventService.js`, tested in `outboxEventService.test.js`). |
| 16 | 🛟 Reliable | Add event streaming | ➖ | Only needed at high scale; current WS pub/sub (`backend/realtime/redisPubSub.js`) + outbox relay covers current volume. |
| 17 | 🛟 Reliable | Archive old data automatically | ⚠️ | Ephemeral TTL indexes auto-purge expired sessions (`48h`), WS tickets (`60s`), and nonces; add cold-archive job if compliance requires retaining resolved records. |
| 18 | 🛟 Reliable | Add service discovery | ➖ | Not needed until running multiple dynamic internal services. |
| 19 | 🛟 Reliable | Give each job its own pool | ✅ | `OutboxPoolManager` (`backend/services/outboxEventService.js`) isolates `critical`/`high`, `standard`, and `low` outbox relays into dedicated bounded worker pools (`outboxEventService.test.js`). |
| 20 | 🛟 Reliable | Use materialized views | ❌ | Queries run live aggregations/filters; add precomputed summary views only when history/analytics queries become hot. |
| 21 | ✨ Premium UI | Add a Ctrl+K command palette | ✅ | `frontend/src/components/common/SearchModal.jsx` with `⌘K` / `Ctrl+K`, debounced search (`useDebounce`), keyboard navigation, and quick actions. |
| 22 | ✨ Premium UI | Add an onboarding tour | ✅ | `frontend/src/components/common/OnboardingTour.jsx` + `frontend/src/lib/onboardingTour.js` (also triggerable from `SearchModal.jsx`). |
| 23 | ✨ Premium UI | Hide the advanced options | ✅ | `Settings.jsx` places low-level BLE/hardware telemetry diagnostics behind a collapsible `Show/Hide Advanced Diagnostics` progressive-disclosure toggle (`aria-expanded`, verified in `settingsUndo.test.jsx`). |
| 24 | ✨ Premium UI | Autosave and restore drafts | ✅ | `useDraftAutosave.js` (debounced, strips sensitive keys) is wired into the `Settings.jsx` safety form (`clearDraft` on save/cancel, `restoreDraft` on edit, tested in `useDraftAutosave.test.js` & `settingsSafetyUx.test.jsx`). |
| 25 | ✨ Premium UI | Break long forms into steps | ✅ | `Register.jsx` splits account creation into a validated 2-step wizard (`STEP 1 OF 2` credentials -> `STEP 2 OF 2` emergency contact & baseline, verified in `registerWizard.test.jsx`). |
| 26 | ✨ Premium UI | Add filters to search | ✅ | `SearchModal.jsx` renders accessible `aria-pressed` category filter chips (`All`, `Emergency`, `Navigate`, `Settings`, `Actions`) alongside debounced query matching (`uiuxFixes.test.jsx`). |
| 27 | ✨ Premium UI | Add deep links to every screen | ✅ | 18 lazy-loaded routes exist in `App.jsx` with `ScrollManager.jsx`; `Settings.jsx` (`?tab=`) and `History.jsx` (`?view=`, `?metric=`, `?range=`) persist view/filter state in URL params (`History.test.jsx`). |
| 28 | ✨ Premium UI | Add tooltips to the buttons | ✅ | Action and icon-only controls across `DashboardHeader.jsx`, `History.jsx`, `Settings.jsx`, and `SearchModal.jsx` provide explicit `title` hover tooltips alongside `aria-label` accessibility labels. |
| 29 | ✨ Premium UI | Add bulk actions | ✅ | `History.jsx` supports multi-select checkboxes on fall incident rows with a `Bulk incident actions` toolbar (`Resolve Selected`, `Mark False Alarm`, `Clear`), tested in `History.test.jsx`. |
| 30 | ✨ Premium UI | Show dates and money by country | ⚠️ | Dates/numbers use browser locale (`toLocaleString`/`toLocaleDateString`/`toLocaleTimeString` across `incidentHistory.js`, `RecentEventsCard.jsx`, `HistorySharePanel.jsx`, `ActivitySummary.jsx`). No currency formatting needed (no billing yet). |

---

## Part 5 — 28 Extended Production Controls (`samajhgaya.tech` Reel `Dhdg3RNx46G`)

| # | Category | Control | Status | TrailGuard Implementation / Next Step |
| :-: | :--- | :--- | :---: | :--- |
| 1 | 🔒 Secure | Add passkeys to my app | ❌ | Auth uses JWT + Google OAuth + RFC 6238 TOTP (`backend/utils/totp.js`). Add WebAuthn/Passkeys if passwordless FIDO2 login is required. |
| 2 | 🔒 Secure | Scan my code for secrets | ✅ | Gitleaks secret scanner (`gitleaks/gitleaks-action`) active in `.github/workflows/security.yml` + `.gitleaks.toml`. |
| 3 | 🔒 Secure | Scan uploads for malware | ➖ | No user file upload endpoints currently exposed in backend. Add ClamAV/quarantine scanning if user uploads are introduced. |
| 4 | 🔒 Secure | Sign my container images | ✅ | `.github/workflows/cd-ghcr.yml` builds immutable `sha-<short>` GHCR images and signs pushed digests keyless via `sigstore/cosign-installer` (`cosign sign --yes` with `id-token: write`). |
| 5 | 🔒 Secure | Rotate the encryption keys | ✅ | `backend/utils/fieldEncryption.js` supports multi-key keyring rotation (`enc:v2:<keyId>:...`) with legacy `enc:v1:` fallback, `needsReencryption()`, and `reencryptField()`/`reencryptFields()` (`fieldEncryption.test.js`); `refreshTokenService.js` rotates refresh tokens. |
| 6 | 🔒 Secure | Give services minimum access | ✅ | Least-privilege `ANALYTICS_MONGODB_URI` (`find`-only on `emergencysessions` in `docs/DEPLOYMENT_RUNBOOK.md`), `backend-private` (`internal: true`) network in `docker-compose.yml`, and RBAC in `backend/config/permissions.js`. |
| 7 | 🔒 Secure | Add bot detection | ✅ | `backend/middleware/botProtection.js` (`authBotGuard`) protects `/api/auth/register` and `/api/auth/login` with honeypot checks, headless/scraper User-Agent blocking, and fail-closed Cloudflare Turnstile siteverify when `TURNSTILE_SECRET_KEY` is set (`botProtection.test.js`). |
| 8 | 📈 Scalable | Split reads and writes (CQRS) | ➖ | Single-primary MongoDB + optional PostgreSQL core suits current scale; avoid premature CQRS complexity until read/write contention demands it. |
| 9 | 📈 Scalable | Add distributed locks | ✅ | `backend/utils/distributedLock.js` provides `createDistributedLockManager` with atomic Redis `SET NX PX` + token-checked Lua unlock (`createRedisLockStore`) and memory fallback (`distributedLock.test.js`), complementing atomic `findOneAndDelete` ticket guards. |
| 10 | 📈 Scalable | Shard my database | ➖ | Ephemeral TTL indexes (`48h` sessions, `60s` WS tickets, nonces) bound collection growth; shard MongoDB/Atlas only at high multi-terabyte volume. |
| 11 | 📈 Scalable | Limit jobs running at once | ✅ | `OutboxRelay` (`backend/services/outboxEventService.js`) enforces bounded concurrent worker pools (`maxConcurrent`), `maxQueueSize` backpressure (`BACKPRESSURE_LIMIT`), and priority lanes (`outboxEventService.test.js`). |
| 12 | 📈 Scalable | Broadcast WebSocket messages | ✅ | Session-scoped WS delivery + cross-instance Redis Pub/Sub (`backend/realtime/redisPubSub.js`, `backend/realtime/socketManager.js`). |
| 13 | 📈 Scalable | Put an API gateway in front | ✅ | Go ingestion/edge gateway (`services/gateway-go`) + Vercel Edge / Nginx ingress routing in front of backend APIs. |
| 14 | 🛟 Reliable | Set an SLO and an error budget | ✅ | Monthly `99.9%` availability SLO, latency targets (`p95 <= 300ms` REST, `<= 500ms` emergency/WS ticket, `<= 2000ms` alert delivery), and `50%` error-budget freeze policy codified in `docs/DEPLOYMENT_RUNBOOK.md`. |
| 15 | 🛟 Reliable | Run chaos tests | ✅ | Automated fault-injection & chaos resilience suite (`backend/tests/chaosResilience.test.js`) covers cascading `CircuitBreaker` outages, `OutboxRelay` burst backpressure/DLQ poison isolation, and single-flight cache fail-open recovery. |
| 16 | 🛟 Reliable | Add API contract tests | ✅ | Automated OpenAPI/Swagger (`backend/config/swagger.js`) route parity, security requirements, and `errorHandler` JSON envelope contract verified in `backend/tests/apiContract.test.js`. |
| 17 | 🛟 Reliable | Use blue-green deployment | ⚠️ | `docs/DEPLOYMENT_RUNBOOK.md` codifies twin blue/green zero-downtime cutover & 15m warm-standby rollback alongside canary rollout and immutable signed GHCR/Vercel builds; slot switching automation stays at the cloud/LB layer. |
| 18 | 🛟 Reliable | Set my RTO and RPO | ✅ | Recovery targets (`RTO <= 15m` rollback / `<= 30m` DB restore; `RPO <= 5m` Atlas PITR, `0` loss on fail-closed `AuditLog`) codified in `docs/DEPLOYMENT_RUNBOOK.md`. |
| 19 | ⚡ Fast | Add ETags to my API | ✅ | Express 5 weak ETags enabled in `backend/app.js` plus explicit SHA-256 `ETag` emission and `If-None-Match` → `304 Not Modified` short-circuiting in `backend/middleware/responseCache.js` (`responseCache.test.js`). |
| 20 | ⚡ Fast | Cancel outdated requests | ✅ | `frontend/src/lib/apiClient.js` links caller `AbortSignal` (`REQUEST_CANCELLED` vs `REQUEST_TIMEOUT`) and `useTelemetryHistory.js` aborts superseded fetches on range/device changes or unmount (`apiClientResilience.test.js`, `settingsSafetyUx.test.jsx`). |
| 21 | ⚡ Fast | Batch the database writes | ✅ | `telemetryService.processReadingsBatch()` + `POST /api/device/readings/batch` persist vitals, environment, location, and fall events in bulk via `insertMany(..., { ordered: false })` (`MAX_BATCH_SIZE = 100`, tested in `telemetryBatch.test.js`). |
| 22 | ⚡ Fast | Run EXPLAIN ANALYZE on queries | ✅ | Read-only MongoDB `.explain("executionStats")` + PostgreSQL `EXPLAIN (ANALYZE, FORMAT JSON)` audit script (`backend/scripts/checkQueryPlans.js`) and unit suite (`backend/tests/checkQueryPlans.test.js`) reject unexpected `COLLSCAN`/`Seq Scan` regressions. |
| 23 | ✨ Premium UI | Add an offline mode | ✅ | PWA Service Worker (`frontend/public/sw.js`) caches app-shell assets and returns offline `/api/` JSON fallback (`PwaUpdateBanner.jsx`). |
| 24 | ✨ Premium UI | Warn about unsaved changes | ✅ | `Settings.jsx` tracks `hasUnsavedSafetyChanges`, guards page exit via `beforeunload`, and renders an inline unsaved-changes notice (`settingsSafetyUx.test.jsx`). |
| 25 | ✨ Premium UI | Say why a button is disabled | ✅ | `Settings.jsx` displays explicit inline reasons + `title`/`aria-describedby` hints whenever `Save changes` is disabled (`!hasUnsavedSafetyChanges` or `busy`), verified in `settingsSafetyUx.test.jsx`. |
| 26 | ✨ Premium UI | Add a version history | ✅ | Snapshot version history helper (`frontend/src/lib/versionHistory.js`) and `VersionHistoryCard.jsx` component provide timestamped snapshot logs and 1-click rollback (`versionHistory.test.jsx`). |
| 27 | ✨ Premium UI | Add a notification inbox | ✅ | `frontend/src/components/app/NotificationBell.jsx` mounted in `DashboardHeader.jsx` with click-outside/Escape dismissal. |
| 28 | ✨ Premium UI | Let users arrange the dashboard | ❌ | `Dashboard.jsx` uses a fixed priority hierarchy (by design); user-customizable layout arrangement is not implemented. |

---

## Part 6 — 28 Extended Production Controls (`samajhgaya.tech` Reel `DhgO569xS4_`)

| # | Category | Control | Status | TrailGuard Implementation / Next Step |
| :-: | :--- | :--- | :---: | :--- |
| 1 | 🔒 Secure | Add SAST scans to CI/CD | ✅ | GitHub CodeQL SAST workflow active in `.github/workflows/codeql.yml`. |
| 2 | 🔒 Secure | Run DAST scans on staging | ❌ | Add automated OWASP ZAP/Nuclei staging scan job once staging URL secrets are provisioned. |
| 3 | 🔒 Secure | Allow only my sites in CORS | ✅ | `backend/app.js` enforces `config.clientUrls.includes(origin)` allowlist validated in production via `validateProductionEnv()`. |
| 4 | 🔒 Secure | Check webhook time and event ID | ➖ | No incoming third-party webhooks yet. Device ingestion already validates `X-Device-Timestamp` (±5m) + `DeviceAuthNonce` replay guard. |
| 5 | 🔒 Secure | Hide passwords & secrets in logs | ✅ | `backend/utils/logger.js` redacts passwords, tokens, nonces, signatures, phone numbers, and vitals/GPS coordinates. |
| 6 | 🔒 Secure | Make an SBOM and scan packages | ✅ | `dependency-review.yml` + `dependabot.yml` scan packages on PRs, and `.github/workflows/cd-ghcr.yml` generates + Cosign-attests an SPDX JSON SBOM (`anchore/sbom-action`) for each pushed container image. |
| 7 | 📈 Scalable | Add a transactional outbox | ⚠️ | `backend/services/outboxEventService.js` provides idempotent outbox envelopes, retry backoff, and DLQ handling (defaults to in-memory storage; DB-transaction wiring in production callers pending). |
| 8 | 📈 Scalable | Use the saga pattern | ➖ | Single-primary MongoDB core today; adopt orchestrated sagas only if splitting distributed multi-service transactions. |
| 9 | 📈 Scalable | Add API versioning | ✅ | `backend/app.js` mounts versioned `/api/v1/*` routes alongside legacy `/api/*` aliases (verified in `apiContract.test.js`). |
| 10 | 📈 Scalable | Merge identical requests | ✅ | `inFlightGetRequests` deduplication in `frontend/src/lib/apiClient.js` + single-flight `COALESCED` in `backend/middleware/responseCache.js`. |
| 11 | 📈 Scalable | Set up CDC on database | ➖ | Not needed at current single-cluster scale. |
| 12 | 📈 Scalable | Add a BFF for web & mobile | ➖ | Express API directly serves React web + Expo mobile cleanly without extra BFF hops. |
| 13 | 🛟 Reliable | Add graceful degradation | ✅ | Critical vs non-critical isolation: PWA offline shell (`sw.js`), `CircuitBreaker` fallbacks, and cached dashboard telemetry (`Dhi-p3UxtaT`). |
| 14 | 🛟 Reliable | Use expand-contract migrations | ⚠️ | Documented rule (`Expand → Dual-Write + Backfill → Contract` from `Dg82jrFMPNV`); apply to any future non-additive Mongo/Postgres column renames. |
| 15 | 🛟 Reliable | Add synthetic monitoring | ➖ | Point external uptime/synthetic probes (BetterStack / Checkly) at `/livez`, `/readyz`, and `/login`. |
| 16 | 🛟 Reliable | Run disaster recovery drills | ⚠️ | RTO (`<= 15m`) & RPO (`<= 5m`) targets documented in `docs/DEPLOYMENT_RUNBOOK.md`; schedule quarterly restore drill verification. |
| 17 | 🛟 Reliable | Monitor queue age and lag | ✅ | `OutboxRelay.getLagMetrics()` and `OutboxPoolManager.getMetrics()` expose `pendingCount`, `oldestPendingAgeMs`, `maxRetryCount`, `deadLetterCount`, and `isLagging` (`outboxEventService.test.js`). |
| 18 | 🛟 Reliable | Reconcile data every night | ➖ | Ephemeral 48h TTL emergency sessions minimize drift; add nightly ledger reconciliation only if billing/external sinks are added. |
| 19 | ⚡ Fast | Set Core Web Vitals budgets | ⚠️ | `vite build` bundles + `@axe-core/playwright` E2E run in CI; add Lighthouse CI assertions for LCP/CLS/INP budgets. |
| 20 | ⚡ Fast | Load hero photo first (`fetchpriority="high"`) | ✅ | `frontend/src/pages/Landing.jsx` sets `fetchPriority="high"` on LCP hero media and `fetchPriority="low"` + `loading="lazy"` on below-the-fold media. |
| 21 | ⚡ Fast | Remove unused JS and CSS | ✅ | Route-level `React.lazy()` code splitting (18 pages) + Tailwind v4 CSS purging. |
| 22 | ⚡ Fast | Turn on HTTP/3 | ✅ | Enabled automatically via Vercel Edge CDN (`www.teaminfinitylabs.tech`). |
| 23 | ✨ Premium UI | Add breadcrumbs to pages | ✅ | Accessible `<Breadcrumb />` (`nav aria-label="Breadcrumb"`) mounted on nested `Activity.jsx` and `History.jsx` routes (`uiPolishPart6To8.test.jsx`). |
| 24 | ✨ Premium UI | Restore focus after a dialog | ✅ | `frontend/src/hooks/useDialogFocusRestore.js` captures `document.activeElement` on open and restores focus on close across `SearchModal`, `SensorDetailModal`, `ActivityDetailModal`, `ActiveRescueQueueModal`, and `FallAlertModal`. |
| 25 | ✨ Premium UI | Add saved views to tables | ⚠️ | `History.jsx` & `Settings.jsx` persist view/filter state in URL query params (`?view=`, `?metric=`, `?range=`, `?tab=`). |
| 26 | ✨ Premium UI | Support many languages (i18n) | ❌ | UI copy is English-only today; add `i18next` / locale dictionaries before multi-region consumer launch. |
| 27 | ✨ Premium UI | Add notification preferences | ⚠️ | Alert channels and emergency contact settings exist in `Settings.jsx`; add granular per-channel quiet-hours toggles when push channels expand. |
| 28 | ✨ Premium UI | Show who is editing right now | ➖ | Single-owner safety profile + responder session assignment; collaborative multi-editor locks are not required. |

---

## Part 7 — 12 Extended Production Controls (`samajhgaya.tech` Reel `DhiudZFxte2`)

| # | Category | Control | Status | TrailGuard Implementation / Next Step |
| :-: | :--- | :--- | :---: | :--- |
| 1 | 🔒 Secure | Add PKCE to login | ⚠️ | Google OAuth runs via server-side Passport flow (`api.teaminfinitylabs.tech`); enforce PKCE (`code_challenge` `S256`) on any public-client/mobile OAuth flow. |
| 2 | 🔒 Secure | Check permission on every field | ✅ | Auth/profile/session controllers validate explicit allowlisted fields and ignore client-supplied `role` / `userId` / privilege escalations. |
| 3 | 🔒 Secure | Limit unzipped upload size | ➖ | `express.json({ limit: "100kb" })` caps JSON bodies; no archive/zip upload endpoints exist. |
| 4 | 📈 Scalable | Add workers when queue grows | ⚠️ | `OutboxPoolManager` isolates bounded worker pools (`maxConcurrent`); add external queue autoscaling if async throughput outgrows single process. |
| 5 | 📈 Scalable | Add a version column | ✅ | `EmergencySession` schema enables `optimisticConcurrency: true` and Mongoose `__v` version tracking (`backend/models/EmergencySession.js`), verified in `emergencyModels.test.js`. |
| 6 | 📈 Scalable | Add read-your-writes | ➖ | Single-primary MongoDB cluster serves strong primary reads today; route post-write reads to primary if read replicas are added. |
| 7 | 🛟 Reliable | Turn on point-in-time recovery | ➖ | Atlas PITR (`RPO <= 5m`) configured at MongoDB Atlas tier (`docs/DEPLOYMENT_RUNBOOK.md`). |
| 8 | 🛟 Reliable | Add request deadlines | ✅ | `AbortController` timeouts (`12000ms` default) in `apiClient.js`, MongoDB `socketTimeoutMS`, and caller `AbortSignal` cancellation. |
| 9 | ⚡ Fast | Use `content-visibility: auto` | ✅ | Utility `.tg-cv-auto` (`content-visibility: auto; contain-intrinsic-size: auto 360px`) defined in `frontend/src/index.css` and applied to below-the-fold sections in `frontend/src/pages/Landing.jsx`. |
| 10 | ⚡ Fast | Run small jobs in idle time | ✅ | `runWhenIdle()` (`requestIdleCallback` + macrotask fallback) powers speculative route prefetching (`prefetch.js`) and stale draft pruning (`pruneExpiredDrafts` in `useDraftAutosave.js`). |
| 11 | ✨ Premium UI | Use container queries | ⚠️ | Responsive breakpoints handle cards well; adopt `@container` queries when embedding reusable telemetry cards in variable-width drawers. |
| 12 | ✨ Premium UI | Test pages at 400% zoom | ✅ | `frontend/e2e/accessibility.spec.js` enforces WCAG 1.4.10 `320px` (400% zoom) zero horizontal overflow checks across public/auth routes. |

---

## Part 8 — 10 Extended Production Controls (`samajhgaya.tech` Reel `DhmoudOR4-e`)

| # | Category | Control | Status | TrailGuard Implementation / Next Step |
| :-: | :--- | :--- | :---: | :--- |
| 1 | 🔒 Secure | Add step-up login for sensitive edits | ✅ | `POST /api/auth/step-up`, `stepUpAuthMiddleware.js`, and `POST /api/auth/change-password` enforce 5-minute step-up re-authentication (verified in `stepUpAuth.test.js`), alongside live TOTP verification on `/api/auth/2fa/disable`. |
| 2 | 🔒 Secure | Allow only own login redirect links | ✅ | Backend `CLIENT_URLS` allowlist + client router restrict OAuth redirects strictly to TrailGuard origins. |
| 3 | 📈 Scalable | Add load shedding | ✅ | `rateLimiter.js` (`shouldSkipApiLimiter`) sheds abusive traffic (`429`) on `/api/*` while exempting `/emergency/*`, `/livez`, `/readyz`, and device telemetry ingestion (`rateLimiterPriority.test.js`); `OutboxPoolManager` provides isolated async priority lanes. |
| 4 | 📈 Scalable | Add DB `UNIQUE` rules | ✅ | Unique indexes on `User.email`, `Device.deviceId`, `EmergencySession.sessionId`, and compound `DeviceAuthNonce` (`deviceId + nonce`). |
| 5 | 🛟 Reliable | Run smoke tests on every update | ✅ | CI (`ci.yml`) + Playwright E2E + `apiContract.test.js` verify every push/PR; Vercel previews verify live builds. |
| 6 | 🛟 Reliable | Check all keys at startup | ✅ | `backend/config/env.js` (`validateProductionEnv`) validates `JWT_SECRET`, `MONGODB_URI`, and `CLIENT_URLS` at startup in production (`envConfig.test.js`). |
| 7 | ⚡ Fast | Animate only with `transform` & `opacity` | ✅ | Enforced in `.agents/rules/motion-standards.md` & `.agents/rules/anti-slop-ui.md` (zero `width`/`height`/`top`/`left` keyframe jitter). |
| 8 | ⚡ Fast | Keep big data in `IndexedDB` | ⚠️ | Mobile uses SQLite rolling target; web uses lightweight `localStorage` caches/drafts (`useDraftAutosave.js`). Move to `IndexedDB` if web stores >5MB telemetry offline. |
| 9 | ✨ Premium UI | Write a summary on every chart | ✅ | Both `ChartCard.jsx` and `ActivitySummary.jsx` render semantic `<figure>` summaries (`Latest`, `Min`/`Avg`/`Max`, or trend range & sample count) verified in `uiPolishPart6To8.test.jsx`. |
| 10 | ✨ Premium UI | Turn on autofill in forms | ✅ | Explicit semantic `autoComplete` (`email`, `current-password`, `new-password`, `username`, `name`, `tel`, `one-time-code`) across `Login`, `Register`, `CompleteProfile`, `Contact`, and `TwoFactorCard`. |

---

## Core Cross-Tier Engineering Rules (`Dhi-p3UxtaT` & `Dg82jrFMPNV`)

1. **Timeout ≠ Failure (`Dhi-p3UxtaT`):** A network timeout on any mutating operation (`SOS trigger`, `2FA setup`, `outbox webhook`) means *"status unknown"*, never automatic failure. Always enforce idempotency keys / status checks before retrying so critical actions never execute twice.
2. **Expand → Dual-Write + Backfill → Contract (`Dg82jrFMPNV`):** Never rename or drop active database columns/fields in one step. Add the new field, dual-write + backfill existing records, retire legacy-only writers and wait for the canary/rollback window (`docs/DEPLOYMENT_RUNBOOK.md`) to expire, reconcile and verify parity, switch all readers to the new field (keeping dual-writes while any reader relies on the legacy field), and only then contract/drop the legacy field.

---

## Bonus Mobile Control

- **Web PWA Auto-Update Banner:** `✅` `frontend/src/components/common/PwaUpdateBanner.jsx` + `injectSwBuildVersion()` in `frontend/vite.config.js` (`controllerchange`-gated reload).
- **Mobile OTA Updates (`expo-updates`):** `✅` `mobile/app.json` (`runtimeVersion` policy `appVersion`, `updates` block) and `mobile/eas.json` (`channel`: `development`/`preview`/`production`) configured. Run `npx expo install expo-updates` in `mobile/` when ready to enable native OTA builds.
