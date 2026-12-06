# TrailGuard / SWAAS — Pre-Launch Security Checklist

**Mandatory Rule Source:** [.agents/rules/pre-deployment-security.md](../../.agents/rules/pre-deployment-security.md)  
**Companion Docs:** [THREAT-MODEL.md](THREAT-MODEL.md) · [DEPLOYMENT_RUNBOOK.md](../DEPLOYMENT_RUNBOOK.md) · [SECURITY_AUDIT.md](../../SECURITY_AUDIT.md)

---

## 1. Pre-Deployment 20-Point Application Gate

### Input Validation & Injection Defense
- [ ] **1. NoSQL / SQL Injection:** Parameterized Mongoose queries only; no `$where` or raw unsanitized query objects (`injectionGuard.js` enabled).
- [ ] **2. XSS & CSP:** Zero unescaped `dangerouslySetInnerHTML`; strict CSP active in [vercel.json](../../vercel.json).
- [ ] **3. CSRF:** State-changing endpoints enforce JSON content-type, origin allowlists, and `SameSite` cookie policies where cookies are used.
- [ ] **4. File Uploads:** Any asset uploads validate MIME magic bytes, cap size, and strip execute permissions.
- [ ] **5. SSRF:** Any outbound server-side fetches validate allowlisted domains and block loopback/private/metadata IPs.

### Auth, Authorization & Access Control
- [ ] **6. BOLA / IDOR:** Every device/session read or mutation checks `Device.userId === req.userId` or session assignment.
- [ ] **7. Rate Limiting:** `authLimiter`, `deviceLimiter`, `telemetryLimiter`, `queryLimiter`, `adminLimiter`, and `apiLimiter` enabled in non-test environments.
- [ ] **8. Password Hashing:** Passwords hashed with `bcrypt` (`>= 10` rounds), never logged or returned.
- [ ] **9. Step-Up / MFA:** High-privilege administrative or ownership-transfer actions enforce step-up verification where applicable.
- [ ] **10. RBAC / Scoping:** Roles (`citizen`, `responder`, `coordinator`, `admin`) enforced via `authorizeRole` / service checks.

### Secrets, Tokens & Cryptography
- [ ] **11. Zero Hardcoded Secrets:** `.env` files excluded from git; secrets injected via hosting secret store (`JWT_SECRET` / `SESSION_SECRET` `>= 32` random bytes, `DEVICE_AUTHORITY_PRIVATE_KEY` set).
- [ ] **12. Ephemeral TTLs:** `WebSocketTicket` (60s), `DeviceAuthNonce`, and `EmergencySession` (48h) TTL indexes verified.
- [ ] **13. Device Ed25519 Auth:** Legacy `/register` endpoints remain `410 Gone`; `POST /api/device/readings` enforces Ed25519 signature + ±5m timestamp + nonce.
- [ ] **14. Secret Rotation & Revocation:** Staging and production use separate DBs, secrets, OAuth callbacks, and Twilio senders.
- [ ] **15. No Credentials in URLs:** WebSocket `/live` rejects `?token=` and `?ticket=`; uses `Sec-WebSocket-Protocol` `ticket.<id>`.

### Transport, Privacy, Auditing & Hardening
- [ ] **16. HTTPS / WSS + HSTS:** TLS enforced in production; `Strict-Transport-Security` active.
- [ ] **17. Security Headers:** `helmet` on backend; `X-Content-Type-Options: nosniff`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy` on frontend.
- [ ] **18. Fail-Closed Audit Log:** `GET /api/emergency/sessions/:sessionId/historical` writes `AuditLog` before query and throws `500 AUDIT_FAILURE` on write error.
- [ ] **19. Log Redaction:** All logs route through `logger.js` (no raw vitals, GPS, JWTs, tickets, nonces, or phone numbers).
- [ ] **20. Safe Error Handling:** `errorHandler.js` omits stack traces and internal driver details in HTTP responses.

---

## 2. Open Audit Release Blockers (from [SECURITY_AUDIT.md](../../SECURITY_AUDIT.md))

Verify status before any production hardware or public launch:
- [ ] **C-01 (Hardware LoRa):** LoRa payloads in `sx1278` path wrapped in authenticated encryption + monotonic sequence numbers (no raw plaintext RF).
- [ ] **C-02 / H-02 / H-03 (Drivers & Console):** Biometric/GPS/IMU telemetry kept out of cleartext UART/flash; routed strictly over encrypted BLE & NVS.
- [ ] **H-01 / H-04 / H-05 (Firmware):** OOB/Numeric Comparison BLE pairing, production `sdkconfig` with Secure Boot V2 + Flash Encryption burned, and dual OTA partitions.
- [ ] **H-06 / M-07 / M-08 (Auth Lifecycle & Pinning):** Review web token storage (`HttpOnly` cookie migration), short-lived JWT + refresh rotation, and mobile TLS certificate pinning.

---

## 3. Automated Security Verification Commands

```bash
# Backend security & WebSocket test suites
cd backend && ./node_modules/.bin/jest tests/securityHardening.test.js tests/deviceAuth.test.js tests/webSocketTicketService.test.js tests/socketManager.test.js tests/injectionGuard.test.js tests/rateLimiter.test.js

# Architecture & circular dependency boundary check
npx --yes dependency-cruiser@18.8.0 --config .dependency-cruiser.cjs backend/server.js frontend/src mobile/src

# Full 4-tier verification
bash scripts/check-all.sh
```
*(Plus GitHub Actions: [.github/workflows/security.yml](../../.github/workflows/security.yml) for Gitleaks + `pnpm audit --prod --audit-level=high`, and [.github/workflows/codeql.yml](../../.github/workflows/codeql.yml).)*
