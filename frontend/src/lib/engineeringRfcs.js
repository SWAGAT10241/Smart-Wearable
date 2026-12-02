/**
 * TrailGuard / SWAAS Engineering RFCs & Architecture Decision Records (ADRs).
 * Documents the implemented 4-tier + polyglot architecture, design rationale,
 * rejected alternatives, and production bottlenecks mitigated on branch SWAAS.
 */

export const ENGINEERING_DOCS = [
  {
    id: "RFC-001",
    kind: "RFC",
    status: "Accepted",
    domain: "Architecture",
    title: "Decoupled 4-Tier + 4-Language Polyglot Ingestion Pipeline",
    summary:
      "Splitting continuous wearable sensing, mobile SQLCipher storage, Node.js incident orchestration, and Go/Python/Rust execution planes to eliminate single-runtime bottlenecks.",
    stack: [
      "ESP32-S3 (ESP-IDF C)",
      "React Native / Expo 58",
      "Node.js Express 5 + MongoDB",
      "Go (gateway-go)",
      "Python (analytics-py)",
      "Rust (crypto-rust)",
    ],
    context:
      "A single Node.js monolith handles REST control flows well, but running synchronous Ed25519 verification, 100k+ concurrent WebSocket fan-out, and kinematic signal math in one event loop causes tail-latency spikes and garbage-collection jitter during mass-rescue incidents.",
    decision:
      "Partition the backend along latency and memory profiles: Go manages massive concurrent WebSocket/UDP ingestion (`services/gateway-go`), Rust handles zero-GC Ed25519 verification and binary unpacking (`services/crypto-rust`), Python evaluates biometric anomalies (`services/analytics-py`), and Express 5 remains the RBAC and TTL session coordinator (`backend/`).",
    alternativesRejected: [
      "Single Node.js cluster for sockets + cryptography + ML scoring (rejected due to V8 heap pressure and shared event-loop starvation).",
      "Moving MongoDB CRUD orchestration into Go (rejected to preserve Mongoose schemas, atomic TTL models, and 16 existing Jest security suites).",
    ],
    bottleneck: {
      problem: "Event-loop blocking & WebSocket fan-out saturation under burst sensor storms",
      mitigation:
        "Goroutine-per-connection fan-out (~2 KB stack per socket) paired with Redis Pub/Sub and zero-GC Rust signature checks; boundaries enforced by dependency-cruiser.",
      verifiedMetric: "0 circular deps across 210 modules; CI runs Jest, Go -race, Python unittest, and Rust clippy -D warnings",
    },
  },
  {
    id: "ADR-001",
    kind: "ADR",
    status: "Implemented",
    domain: "Privacy",
    title: "Local-First 7-Day Encrypted SQLite vs. Continuous Cloud Telemetry",
    summary:
      "Keeping routine vitals and GPS inside an on-device SQLCipher database while bounding emergency cloud uploads strictly to 6 hours and 75 KB.",
    stack: [
      "expo-sqlite (SQLCipher)",
      "expo-secure-store",
      "telemetrySampleCodec.js",
      "RSA-OAEP-256 + A256GCM",
    ],
    context:
      "Streaming continuous heart rate, SpO2, and GPS coordinates to cloud MongoDB collections 24/7 violates wilderness privacy, wastes cellular/LoRa bandwidth, and creates a high-value PHI breach target.",
    decision:
      "Store minute-bucket telemetry locally in SQLCipher for 7 days (`168 hours` / max `10,080` samples) on the companion device. Cloud transmission activates only on an uncancelled SOS/fall trigger (`<= 6 hours` pre-incident / max `360` samples / `75 KB` hybrid-encrypted dossier) or explicit owner consent.",
    alternativesRejected: [
      "Unencrypted AsyncStorage JSON blobs (rejected: readable on rooted devices and slow to range-query over 7 days).",
      "Uploading full 7-day unencrypted arrays on every SOS (rejected: exceeds cellular/LoRa payload budgets and violates minimal-disclosure bounds).",
    ],
    bottleneck: {
      problem: "LoRa / edge dead-zone payload bloat and 7-day SQLite query memory spikes",
      mitigation:
        "Compact 12-slot numeric minute arrays split lazily into vitals/environment/location feeds, deduplicated safely against cloud slices without throwing on malformed timestamps.",
      verifiedMetric: "7d local retention | 6h emergency cap | 360-sample / 75 KB dossier ceiling | 48h EmergencySession TTL",
    },
  },
  {
    id: "ADR-002",
    kind: "ADR",
    status: "Implemented",
    domain: "Security",
    title: "Asymmetric Ed25519 Device Auth + Anti-Replay Nonce Ring",
    summary:
      "Eliminating device spoofing and payload tampering on POST /api/device/readings using canonical SHA-256 body signing and ±5-minute skew bounds.",
    stack: [
      "Ed25519 (libsodium / crypto)",
      "SHA-256 Canonical Digest",
      "DeviceAuthNonce TTL Index",
      "deviceAuthMiddleware.js",
    ],
    context:
      "Accepting JSON `deviceId` or `userId` values from callers allows trivial impersonation and replay attacks where an attacker replays stale emergency packets or mutates vitals in transit.",
    decision:
      "Require four cryptographic headers (`X-Device-ID`, `X-Device-Timestamp`, `X-Device-Nonce`, `X-Device-Signature`) verified against the provisioned `Device.publicKey` over `SHA-256(rawBody)`, enforced within a `±5-minute` window and backed by a compound unique TTL nonce collection (`DeviceAuthNonce`).",
    alternativesRejected: [
      "Static shared HMAC secret baked into firmware images (rejected: single extraction compromises every wearable in the fleet).",
      "ID-only device registration (`POST /api/device/register`) (deprecated and locked down to HTTP 410 in favor of signed challenge pairing).",
    ],
    bottleneck: {
      problem: "Unbounded nonce table growth causing index bloat on high-rate telemetry routes",
      mitigation:
        "Timestamp skew rejection (`±5m`) limits active nonce lifetime so MongoDB TTL indexes sweep stale nonces automatically, combined with tiered `telemetryLimiter`.",
      verifiedMetric: "±5m skew enforcement | 32-byte URL-safe nonce | HTTP 401 fail-closed verification",
    },
  },
  {
    id: "ADR-003",
    kind: "ADR",
    status: "Implemented",
    domain: "Security",
    title: "Fail-Closed WebSocket Subprotocol Tickets & Scoped Delivery",
    summary:
      "Removing URL query credentials and global broadcast sets in favor of atomic 60-second tickets and owner/session-scoped rooms.",
    stack: [
      "WebSocketTicket (MongoDB TTL)",
      "Sec-WebSocket-Protocol",
      "socketManager.js",
      "findOneAndUpdate",
    ],
    context:
      "Passing JWTs in `/live?token=...` leaks credentials into reverse-proxy, CDN, and browser history logs. Simultaneously, a global `clients.add(ws)` broadcast fan-out leaks vitals and coordinates across unrelated tenants.",
    decision:
      "Issue single-use 60-second tickets via `POST /api/emergency/ws-ticket`, pass them in the `Sec-WebSocket-Protocol` header (`trailguard, ticket.<ticket>`), consume them atomically with `findOneAndUpdate`, close invalid handshakes immediately (`4001`), and isolate streams by `userId` and verified `sessionId` subscriptions.",
    alternativesRejected: [
      "Short-lived JWT passed in WebSocket query parameters (rejected: still logged by Nginx/load-balancer access logs).",
      "Post-connect JSON `{ token }` auth frame (rejected: leaves unauthenticated sockets open holding file descriptors).",
    ],
    bottleneck: {
      problem: "Ticket race replays and cross-tenant telemetry leakage under reconnect storms",
      mitigation:
        "Atomic single-use ticket consumption in MongoDB guarantees a captured ticket cannot establish a second socket, while `shouldDeliverToClient()` enforces per-session filtering.",
      verifiedMetric: "60s ticket TTL | 0 query-string auth paths | immediate 4001 rejection",
    },
  },
  {
    id: "RFC-002",
    kind: "RFC",
    status: "Accepted",
    domain: "Security",
    title: "Fail-Closed Pre-Access Audit Logging & Atomic Consent Workflow",
    summary:
      "Ensuring responder telemetry replay never happens unlogged and preventing race conditions on multi-day history consent approvals.",
    stack: [
      "AuditLog (Mongoose)",
      "HistoryShareRequest",
      "historyWindow.js",
      "logger.js",
    ],
    context:
      "During responder emergency replay (`GET /api/emergency/sessions/:sessionId/historical`), catching or deferring audit writes opens a blind spot if MongoDB hiccups. Separately, concurrent approve/reject taps on a consent request can cause double-state corruption.",
    decision:
      "Write an immutable `AuditLog` record before querying health/GPS data and immediately abort with `HTTP 500 AUDIT_FAILURE` if the audit write fails. For 7-day consent shares (`HistoryShareRequest`, 24h TTL), enforce strict ISO calendar validation (rejecting e.g. `2026-02-30`) and atomic conditional updates returning `409 REQUEST_ALREADY_HANDLED`.",
    alternativesRejected: [
      "Async fire-and-forget audit queues (rejected: allows PHI reads to succeed even when audit persistence fails).",
      "Read-then-save Mongoose document updates on consent approvals (rejected: vulnerable to parallel double-writes).",
    ],
    bottleneck: {
      problem: "Replica-set failover audit blind spots and concurrent owner consent taps",
      mitigation:
        "Synchronous pre-read audit write barrier + atomic `findOneAndUpdate({ status: 'pending' })` transitions + structured redacted single-line JSON logs (`logger.js`).",
      verifiedMetric: "HTTP 500 AUDIT_FAILURE barrier | 409 atomic race guard | Max 7d / 168h consent window",
    },
  },
  {
    id: "ADR-004",
    kind: "ADR",
    status: "Implemented",
    domain: "Performance",
    title: "Route Code-Splitting, IoC Prefetching & Web CSP/HSTS Hardening",
    summary:
      "Breaking up a monolithic frontend bundle without circular imports while locking down Vercel and Nginx security headers.",
    stack: [
      "React 19 lazy() + Suspense",
      "Vite 8 / Tailwind v4",
      "dependency-cruiser",
      "Vercel & Nginx CSP / HSTS",
    ],
    context:
      "Eagerly importing every dashboard, map, and legal page bloated the initial frontend bundle to ~1.76 MB alongside multi-megabyte PNG assets, while direct page prefetch imports risked circular module dependencies. Deployment configs also lacked CSP and HSTS headers (`SECURITY_AUDIT.md` H-07).",
    decision:
      "Convert all 17 routes in `App.jsx` to `React.lazy`, register dynamic loaders at the root via an Inversion-of-Control registry (`utils/prefetch.js`), convert hero assets to WebP (`35 KB` / `125 KB`), and enforce `script-src 'self'`, `object-src 'none'`, `worker-src 'self' blob:`, and `Strict-Transport-Security` across `vercel.json` and `frontend/nginx.conf` (using `expires 1y` instead of child `add_header` so static assets keep all security headers).",
    alternativesRejected: [
      "Dynamic loader map inside `utils/prefetch.js` importing `pages/*` directly (rejected: violated `no-circular` DAG hierarchy).",
      "CSP with `'unsafe-inline'` scripts (rejected: neutralizes XSS defense).",
    ],
    bottleneck: {
      problem: "Cold-start mobile web load latency, Vite chunk bloat, and Nginx header-drop pitfall",
      mitigation:
        "17 split route chunks + WebP compression + single-origin `expires 1y` static caching that inherits server-level CSP/HSTS (`always`).",
      verifiedMetric: "15/15 Vitest suites (60 tests) | 446ms Vite prod build | 0 circular deps",
    },
  },
  {
    id: "RFC-003",
    kind: "RFC",
    status: "Implemented",
    domain: "Reliability",
    title: "Supply-Chain Pinning, Root Semver Floors & Open Backlog",
    summary:
      "Eliminating floating CI tags and Expo SDK 57 dependency drift, plus the transparent roadmap for remaining high-risk milestones.",
    stack: [
      "40-char SHA Action Pins",
      "pnpm-workspace.yaml Overrides",
      "Weekly Dependabot",
      "CodeQL + Gitleaks v3",
    ],
    context:
      "Mutable `@v2`/`@v3`/`@master` workflow refs trigger supply-chain alerts, and a stale Expo SDK 57 `expo-constants` pin inside an Expo 58 mobile workspace held back transitive fixes across `cross-spawn`, `minimatch`, `ws`, `terser`, and `node-forge`.",
    decision:
      "Pin every third-party GitHub Action to an immutable 40-character commit SHA, upgrade Dependabot across all 6 ecosystems to weekly, remove legacy SDK 57 mobile pins, and enforce safe semver floors (`cross-spawn >=7.1.0`, `minimatch >=11.0.8`, `ws >=8.23.0`, `terser >=5.51.3`, `node-forge >=1.4.4`).",
    alternativesRejected: [
      "Silencing `pnpm audit` exit codes in CI (rejected: hides real critical/high advisories).",
      "Pinning exact patch versions everywhere without floor ranges (rejected: blocks automated Dependabot patch merges).",
    ],
    bottleneck: {
      problem: "8 production advisories failing Mobile Dependency Audit and floating GitHub Action tags",
      mitigation:
        "Root workspace floor alignment + refreshed `pnpm-lock.yaml` + SHA-pinned CI workflows running mobile `pnpm test` automatically.",
      verifiedMetric: "0 high/critical vulnerabilities in mobile audit | 4/4 CI workflows passing",
    },
  },
];

export const SYSTEM_INVARIANTS_SUMMARY = [
  { label: "Emergency Session TTL", value: "48 Hours", detail: "Auto-purged via MongoDB TTL index" },
  { label: "Cloud Emergency Bound", value: "6 Hours", detail: "Max 360 samples / 75 KB encrypted dossier" },
  { label: "Mobile Local Buffer", value: "7 Days", detail: "168h / 10,080 samples in SQLCipher" },
  { label: "WS Auth Ticket TTL", value: "60 Seconds", detail: "Single-use via Sec-WebSocket-Protocol" },
];

export const REMAINING_ROADMAP_ITEMS = [
  {
    id: "H-06 / M-07",
    area: "Web + Backend Auth",
    title: "HttpOnly Cookie Sessions & 15-Minute Refresh Rotation",
    status: "Open",
    detail:
      "Move browser JWT persistence out of localStorage (AuthContext.jsx) into HttpOnly, Secure, SameSite=Strict cookies with short-lived access tokens.",
  },
  {
    id: "C-01 / H-01–H-05",
    area: "Hardware Firmware",
    title: "LoRa AEAD Encryption, BLE OOB Pairing & Secure Boot V2",
    status: "Open",
    detail:
      "Wrap SX1278 LoRa packets in AES-128-CCM / ChaCha20-Poly1305, enable ESP32-S3 Flash Encryption + dual OTA partitions, and switch BLE from Just Works to OOB/Numeric Comparison.",
  },
  {
    id: "M4.1 / M4.2",
    area: "Frontend & Mobile UI",
    title: "Offline Vector Tile Cache, Bundle Trim & Live GPS Strip",
    status: "Active",
    detail:
      "Cache OpenFreeMap vector tiles for basecamp blackouts, trim MapLibre chunk weight (1,076.91 kB), merge stashed UI polish, and replace static 12-satellite text in mobile DashboardScreen.js.",
  },
];
