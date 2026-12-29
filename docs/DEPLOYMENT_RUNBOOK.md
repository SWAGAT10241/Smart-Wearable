# TrailGuard deployment runbook

This runbook applies to the `SWAAS` staging branch and the subsequent production release to `main`.

## Environment boundaries

- `SWAAS` is the integration and staging branch. Do not expose it to real safety users.
- `main` is the production release branch. Merge only through a reviewed pull request with all required checks green.
- Use different MongoDB databases, credentials, OAuth redirect URIs, Twilio senders, and API origins for staging and production.

## Required configuration

Copy `.env.example` to `.env` for local Compose use. Set every value marked as required; production values must be injected through the hosting provider's encrypted secret store, never committed.
Use URI-safe ASCII characters for `MONGO_ROOT_USER` and a lowercase
hexadecimal `MONGO_ROOT_PASSWORD`, because Compose inserts them into a
MongoDB URI.

Required backend values:

- `MONGODB_URI`
- `JWT_SECRET` and `SESSION_SECRET` (at least 32 characters)
- `CLIENT_URLS` (comma-separated, exact public origins)
- `DEVICE_AUTHORITY_PRIVATE_KEY` for secure device receipts

For the Docker frontend, use `VITE_API_URL=/api` and a public `VITE_WS_URL` such as `wss://app.example.com/live`. The Nginx container proxies `/api` and `/live` to the backend.

## Local Compose stack

The root `docker-compose.yml` runs MongoDB, Redis, the Node.js API, Go gateway,
Python analytics worker, and frontend. Copy the root `.env.example` to `.env`,
replace its placeholders, then start with `docker compose up --build`.

Redis is private to the Compose backend network, requires a password, limits
Pub/Sub client buffers, caps its memory, and persists its keyspace with RDB
snapshots and AOF. Redis Pub/Sub messages themselves are ephemeral and are not
replayed from snapshots. MongoDB, Redis, Python analytics, and the Node API have
no published host ports. The frontend and Go gateway are the only published
services; development defaults bind them to loopback. Set
`FRONTEND_BIND_ADDRESS` and `GATEWAY_BIND_ADDRESS` deliberately for deployment,
and protect public ingress with the deployment's firewall and TLS termination.
The backend and gateway join the private network; the frontend is ingress-only.

<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:fe6f412bfbb120f6f11f524449fc4b0b590ccd95a484911fee0253cadee56e09 -->

The Python worker analyzes emergency messages from `telemetry:raw`. For
other messages it first verifies the device and session against MongoDB,
including the session status (`active` or `escalated`) and expiry. Configure
`ANALYTICS_MONGODB_URI` with the session database in the URI path and a
dedicated MongoDB user granted only the `find` action on the
`emergencysessions` collection in that database. Without that URI or when
verification fails, the worker skips non-emergency messages. Raw Redis
publication continues unchanged.

The worker publishes analysis to `telemetry:verified` and high-risk results to
`emergency:alerts`. The Node API intentionally does not consume those alerts or
trigger emergency actions until the event schema and authorization contract are
defined.

<!-- /coderabbit-ai-generated:v1 -->

## Staging release

1. Merge the approved change into `SWAAS`; CI must be green.
2. Build the containers with a staging-only `.env` file and run `docker compose config` to validate interpolation.
3. Start the stack, then verify:
   - `GET /livez` returns `200`.
   - `GET /readyz` returns `200` only after MongoDB is connected.
   - Web login, device pairing, scoped WebSocket updates, and emergency-alert delivery work with staging credentials.
4. Verify that no normal telemetry is uploaded outside an authorized emergency session.

## Production release

1. Merge `SWAAS` into `main` through a reviewed pull request after staging sign-off.
2. Confirm database backup/restore capability and a current backup before release.
3. Deploy one backend instance or a small canary group first; do not release all traffic at once.
4. Monitor API 5xx rate, readiness failures, WebSocket disconnects, and emergency-alert delivery for 15 minutes before widening traffic.
5. Perform an external HTTPS/WSS smoke test using a real user flow, not only a health endpoint.

## Blue-green cutover procedure

When deploying container releases onto twin blue/green slots:

1. Deploy the new signed GHCR image digest (`sha-<short>`) into the idle **green** slot while production traffic stays on **blue**.
2. Verify `/livez`, `/readyz`, OpenAPI `/api/docs/swagger.json`, and an authenticated WebSocket ticket handshake on the green slot before switching ingress.
3. Shift ingress weight atomically (`blue -> green`) and keep the warm **blue** slot standing by for 15 minutes to allow instant zero-build rollback if any rollback trigger fires.

## Service level objectives (SLO) & error budget

- **Availability SLO:** `99.9%` monthly availability across emergency session endpoints (`POST /api/emergency/sessions`, status/location updates, `POST /api/emergency/ws-ticket`) and `/readyz` probes (30-day error budget: ~43.2 minutes of outage or `0.1%` failed eligible requests).
- **Latency SLO:** Authenticated REST API `p95 <= 300ms` (monitored via `GET /api/health` latency snapshot from `backend/middleware/latencyMetrics.js`); emergency session initiation and WebSocket ticket issuance `p95 <= 500ms`.
- **Realtime Alert Delivery SLO:** Session creation to scoped WebSocket broadcast / priority outbox dispatch `p95 <= 2000ms`.
- **Error Budget Policy:** If monthly error budget consumption exceeds `50%` or any rollback trigger fires, freeze non-critical feature deploys on `SWAAS`/`main` and prioritize stability/latency fixes until healthy error margin recovers.

## Recovery objectives (RTO & RPO)

- **RTO (Recovery Time Objective):**
  - Stateless backend/frontend rollback or container image redeploy: `<= 15 minutes`.
  - Primary database restoration from verified backup (`scripts/backup-mongodb.sh` or Atlas snapshot): `<= 30 minutes`.
- **RPO (Recovery Point Objective):**
  - MongoDB Atlas Point-in-Time Recovery (production): `<= 5 minutes` (or latest scheduled backup interval for self-hosted `backup-mongodb.sh` deployments).
  - Security `AuditLog` writes for protected emergency history queries: `0` data-loss tolerance (fail-closed `AUDIT_FAILURE` prevents unlogged reads).

## Rollback triggers

Roll back immediately when any of these occurs:

- API 5xx error rate exceeds 1% for five consecutive minutes.
- `/readyz` fails for two consecutive probe intervals.
- A user can receive another user's telemetry or location.
- Emergency alert delivery fails or device authentication rejects valid traffic unexpectedly.
- Login, device pairing, or emergency-session creation fails during the release smoke test.

## Rollback procedure

1. Stop the rollout and direct traffic back to the previously healthy image/version.
2. Confirm `/livez`, `/readyz`, login, and a scoped WebSocket connection on the restored version.
3. Preserve redacted logs and deployment metadata for incident review.
4. Do not run destructive database rollbacks; use backward-compatible schema changes and restore only from a verified backup when necessary.
