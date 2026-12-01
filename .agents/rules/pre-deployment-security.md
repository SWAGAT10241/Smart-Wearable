# Pre-Deployment 20-Point Security Checklist Rule

All AI agents (Google Antigravity, GitHub Copilot, Cursor, Claude Code, etc.) and engineers working on SWAAS / TrailGuard must strictly verify and enforce these 20 security invariants prior to proposing, committing, or deploying any code.

---

## 1. Input Validation & Injection Defense
1. **SQL / NoSQL Injection:** All database queries must use parameterized interfaces (Mongoose schemas, ORM/query builders) with strict input typing. Never concatenate user strings into raw queries (`$where`, raw SQL, or unsanitized object queries).
2. **Cross-Site Scripting (XSS):** All user-supplied output rendered in DOM/views must be HTML-escaped. React JSX auto-escaping must not be bypassed via `dangerouslySetInnerHTML`. Enforce a strict Content Security Policy (CSP).
3. **Cross-Site Request Forgery (CSRF):** State-changing endpoints must enforce `SameSite=Lax` or `Strict` cookie policies, anti-CSRF tokens, or strict JSON content-type and origin/referer verification.
4. **Secure File Uploads:** Uploaded assets must be validated by MIME type (magic numbers, not just extension), size-capped, stored in isolated buckets or sandboxes, and stripped of executable permissions.
5. **Server-Side Request Forgery (SSRF):** Backend HTTP requests targeting external URLs must validate destination domains against an explicit whitelist and strictly reject private, link-local, loopback, and cloud metadata IP ranges (`127.0.0.1`, `10.0.0.0/8`, `192.168.0.0/16`, `169.254.169.254`).

---

## 2. Authentication, Authorization & Access Control
6. **BOLA / IDOR Defense (Broken Object Level Authorization):** Every data access request must verify device/resource ownership against the authenticated token (`Device.userId === req.userId`). Never trust client-supplied IDs in request parameters or payloads.
7. **Rate Limiting & Abuse Prevention:** Enforce tiered rate limiting on public and critical routes: `authLimiter` (login/register), `deviceLimiter` (registration/pairing), and `telemetryLimiter` (data submission).
8. **Cryptographic Password Hashing:** User passwords must be hashed using `bcrypt` (work factor ≥ 10) or `argon2id` with per-user unique cryptographic salts. Plaintext passwords must never touch logs, storage, or transit unencrypted.
9. **Multi-Factor Authentication (MFA / 2FA):** Sensitive actions (administrative operations, credential changes, device ownership transfer) must require step-up authentication or multi-factor verification (TOTP / WebAuthn).
10. **Role-Based Access Control (RBAC) & Row-Level Security (RLS):** Strictly enforce role gates (`citizen`, `responder`, `coordinator`, `admin`) on API routes. Database queries must constrain tenant and ownership scope at the query level.

---

## 3. Secrets, Tokens & Cryptography
11. **Zero Hardcoded Secrets:** Credentials, private keys, database connection strings, and JWT secrets must never be committed to source code. All secrets must be loaded from validated environment configurations (`config/env.js`).
12. **Ephemeral TTL Tokens & Single-Use Tickets:** High-privilege tokens and WebSocket tickets must be short-lived (e.g., 60-second single-use tickets for `/live`), atomically consumed via database operations, and automatically purged via MongoDB TTL indexes.
13. **Cryptographic Device Authentication:** IoT devices must authenticate using pre-provisioned Ed25519 asymmetric signatures with nonce replay protection (`X-Device-Nonce`, `X-Device-Timestamp` within ±5-minute skew).
14. **Safe Secret Rotation & Invalidation:** Token revocation mechanisms (refresh token rotation, session invalidation on password change or logout) must be fully enforced server-side.
15. **No Credentials in URLs:** Tokens, passwords, and sensitive keys must never appear in query parameters (which leak into browser histories, access logs, and proxies). Always use Authorization headers or WebSocket subprotocols.

---

## 4. Transport, Privacy, Auditing & Deployment Hardening
16. **Strict Transport Security (HTTPS / WSS):** All external network communication must enforce TLS 1.3 / 1.2 with HSTS (`Strict-Transport-Security`) headers enabled. Unencrypted HTTP/WS is strictly prohibited in production.
17. **Security Headers (Helmet):** The backend must include essential defense headers: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy`.
18. **Fail-Closed Security Audit Logging:** Access to sensitive personal health and location telemetry must write an immutable entry to `AuditLog` *before* data retrieval. If audit logging fails, the request must immediately fail closed (`AUDIT_FAILURE`, HTTP 500).
19. **PII & Sensitive Data Redaction:** Passwords, tokens, GPS coordinates, vitals, nonces, and phone numbers must be automatically masked by `logger.js` before being emitted. Single-line structured JSON logs must be used in production.
20. **Safe Error Handling (Zero Stack Traces in Production):** API error responses must return generic, sanitized error codes (`message`, `errorId`) without leaking raw database queries, internal stack traces, or server environment details to clients.
