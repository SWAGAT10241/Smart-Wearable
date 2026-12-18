# System Architecture & Component Topology

**Project:** SWAAS (Smart Wearable Assistance & Alert System) / TrailGuard  
**Document Version:** 2.5.0  
**Architecture Policy:** Single Source of Truth — Zero-Tolerance Safety, Privacy & Architectural Invariants  
**Companion Documents:** [AGENTS.md](AGENTS.md) · [SECURITY_AUDIT.md](SECURITY_AUDIT.md) · [STRATEGIC_REPOSITORY_ROADMAP.md](STRATEGIC_REPOSITORY_ROADMAP.md)

---

## 1. 4-Tier Zero-Tolerance System Architecture

TrailGuard operates across four tightly decoupled tiers, enforcing a strict **Local-First Privacy** model where background health telemetry remains on the wearer's device and only explicit emergency packages enter the cloud.

```mermaid
flowchart TD
    subgraph Tier1["Tier 1: Wearable Sensing Tier (Hardware)"]
        W["ESP32-S3 Microcontroller<br/>(FreeRTOS / C)"]
        S1["MAX30100 PPG<br/>(Heart Rate & SpO2)"]
        S2["MPU6050 6-Axis IMU<br/>(Kinematic Impact & Tilt)"]
        S3["NEO-6M GPS<br/>(WGS84 Coordinates)"]
        S4["SX1278 LoRa Beacon<br/>(15km Long-Range Sub-GHz)"]
        W --- S1
        W --- S2
        W --- S3
        W --- S4
    end

    subgraph Tier2["Tier 2: Mobile Companion Tier (Local-First)"]
        M["React Native / Expo 58 Companion"]
        LDB[("Encrypted Local SQLite Store<br/>7-Day Rolling Telemetry + Offline SOS Queue")]
        RE["On-Device Edge Risk Engine<br/>(Freefall + Shock + Repose Heuristic)"]
        M --- LDB
        M --- RE
    end

    subgraph Tier3["Tier 3: Cloud Coordinator & Polyglot Realtime Tier"]
        B["Express 5 / Node.js Coordinator"]
        GO["Go Ingestion Gateway<br/>(High-Concurrency Stream Parser)"]
        RD[("Redis RESP2 Pub/Sub<br/>Cross-Host WS Failover")]
        DB[("MongoDB Database<br/>(Ephemeral 48h TTL Collections)")]
        WS["Session-Scoped WebSocket (/live)<br/>(Single-Use 60s Tickets)"]
        B --- DB
        B --- WS
        B --- RD
        GO --- DB
        GO --- WS
    end

    subgraph Tier4["Tier 4: Monitoring & Rescue Web Tier"]
        R["Vite / React 19 Rescue Dashboard"]
        MAP["MapLibre GL Tactical Mapping"]
        PAL["Command Palette (⌘K) & Search"]
        SCR["Lenis Inertial Smooth Scroll Engine"]
        R --- MAP
        R --- PAL
        R --- SCR
    end

    W -->|"Authenticated BLE Link (ECDH P-256 / AES-128)"| M
    M -->|"Explicit Emergency Package Only (HTTPS / Ed25519)"| B
    M -.->|"High-Volume Emergency Stream"| GO
    B <-->|"Session-Scoped WebSocket Handshake (Single-Use Ticket)"| R
    R -->|"Authenticated REST / Rescue Dispatch"| B
```

---

## 2. Cryptographic Device Ingestion & Authentication Sequence

Hardware devices and mobile companions prove identity via pre-provisioned asymmetric **Ed25519 digital signatures**. The cloud backend never trusts client-supplied identifiers in request bodies.

```mermaid
sequenceDiagram
    autonumber
    participant D as Wearable / Companion
    participant G as Node.js / Go Gateway
    participant NDB as DeviceAuthNonce Store
    participant DevDB as Device Registry

    D->>D: 1. Generate SHA-256 Digest of Raw Payload Body
    D->>D: 2. Sign (Timestamp + Nonce + Digest) with Ed25519 Private Key
    D->>G: 3. HTTPS POST with Headers:<br/>X-Device-ID, X-Device-Timestamp, X-Device-Nonce, X-Device-Signature
    
    critical Verify Replay Protection
        G->>G: Verify Timestamp within ±5 minute skew window
        G->>NDB: Atomic insert (deviceId + nonce) with compound unique index & TTL
        Note over G,NDB: If nonce already exists → Reject HTTP 401 (REPLAY_ATTACK)
    end

    critical Verify Cryptographic Signature
        G->>DevDB: Lookup Device.publicKey by X-Device-ID
        G->>G: Recompute SHA-256 Digest of raw request body
        G->>G: Verify Ed25519 signature against registered publicKey
        Note over G: If signature invalid → Reject HTTP 401 (INVALID_DEVICE_SIGNATURE)
    end

    G-->>D: 200 OK (Device Authenticated & Authorized)
```

---

## 3. Fail-Closed Security Audit Logging Sequence

Under **Invariant 3**, protected health records, historical incident telemetry, and live location tracks must write an immutable audit trail entry **before** querying the database. Fail-open behavior is strictly prohibited.

```mermaid
sequenceDiagram
    autonumber
    participant Res as Rescue Responder / Coordinator
    participant API as Emergency Session Controller
    participant AL as AuditLog Collection
    participant DB as Emergency / Historical Telemetry DB

    Res->>API: GET /api/emergency/sessions/:sessionId/historical (Bearer JWT)
    API->>API: 1. Authorize Responder Assignment / Role
    
    rect rgb(254, 242, 242)
        Note over API,AL: Mandatory Fail-Closed Audit Gate
        API->>AL: 2. Write Immutable Audit Entry<br/>(accessorId, targetSessionId, action, timestamp, ip)
        alt Audit Write Fails (DB timeout, replica failover)
            AL-->>API: Write Error / Timeout
            API-->>Res: 500 AUDIT_FAILURE (Health Data Withheld)
            Note over API,Res: ZERO historical or location data is ever returned.
        else Audit Write Succeeds
            AL-->>API: 201 Created (Audit Record Committed)
        end
    end

    API->>DB: 3. Execute Bounded Historical Query (Max 6 hours, ≤100 points)
    DB-->>API: Historical Telemetry Records
    API-->>Res: 200 OK (Audited Telemetry Payload)
```

---

## 4. Single-Use Ticket WebSocket Handshake Sequence

To prevent URL credential leakage in proxy and server access logs (**Anti-Pattern 1**), clients acquire an ephemeral, single-use ticket via REST and upgrade through WebSocket subprotocol negotiation.

```mermaid
sequenceDiagram
    autonumber
    participant UI as React Web Dashboard
    participant API as Express Auth / Ticket API
    participant TDB as WebSocketTicket Collection (TTL 60s)
    participant WS as Session-Scoped WebSocket (/live)

    UI->>API: POST /api/emergency/ws-ticket (Bearer JWT)
    API->>API: Validate user permissions and session subscription scope
    API->>TDB: Create ephemeral ticket (opaque UUID, userId, scope, TTL 60s)
    API-->>UI: 200 OK { ticket: "uuid-v4-ticket" }

    UI->>WS: Upgrade Connection to /live<br/>Sec-WebSocket-Protocol: "trailguard, ticket.<uuid-v4-ticket>"
    
    critical Atomic Ticket Consumption
        WS->>TDB: findOneAndUpdate({ ticket, consumedAt: null }, { consumedAt: now })
        alt Ticket Expired or Already Consumed
            WS-->>UI: 4401 Unauthorized (Close WebSocket immediately)
        else Ticket Valid
            WS->>WS: Bind WebSocket connection to authenticated userId and scoped sessions
            WS-->>UI: 101 Switching Protocols
        end
    end

    Note over UI,WS: Scoped Realtime Feed Active (Device Owner & Assigned Session Events Only)
```

---

## 5. The 10 Mandatory Architectural Invariants

| # | Invariant | Enforcement Mechanism | Failure Consequence |
| :- | :--- | :--- | :--- |
| **1** | **Local-First Privacy** | 7-day rolling SQLite buffer on mobile device; continuous health data never streams to cloud. | Immediate architectural failure. |
| **2** | **Emergency-Bounded Sharing** | Cloud transmission strictly unlocked only during active SOS or uncancelled fall countdowns; max 6-hour history replay. | Replay query blocked at API boundary. |
| **3** | **Fail-Closed Audit Logging** | Pre-read immutable write to `AuditLog`. | Throws `AUDIT_FAILURE` (HTTP 500); zero health data returned. |
| **4** | **Cryptographic Device Auth** | Asymmetric Ed25519 digital signatures, raw payload SHA-256 digest, and anti-replay nonces. | Rejects with HTTP 401; untrusted client IDs dropped. |
| **5** | **Ephemeral Retention & TTL** | Automated MongoDB TTL indexes: 60 seconds on `WebSocketTicket`, 48 hours on `EmergencySession`. | Stale records purged automatically by database engine. |
| **6** | **Session-Scoped Realtime** | Single-use ticket upgrade over `/live`; room subscriptions scoped strictly to assigned `sessionId`. | Global broadcast prohibited; unauthorized clients disconnected. |
| **7** | **Structured Redacted Logging** | `logger.js` automatically redacts credentials, JWTs, GPS lat/long, heart rate, SpO2, and phone numbers. | Sensitive PII never leaks into server logs or external APM. |
| **8** | **Anti-Slop Frontend Standard** | High-density tactical UI, zero fake sci-fi HUD slop, strict typographic and edge alignment. | Immediate design review rejection. |
| **9** | **OKLCH & Hex Exclusivity** | Theme tokens, semantic scales, and dynamic palettes must strictly use `oklch(L C H)` or 6-digit Hex. | Legacy `hsl()`, `hsla()`, and raw `rgba()` prohibited. |
| **10** | **Pre-Deployment Checklist** | Mandatory 20-point verification (Injection, Auth/BOLA, Secrets, Transport/Audit) before any staging. | Pre-deployment pipeline gate blocked. |

---

## 6. Role-Based Access Control (RBAC) Matrix

| Endpoint / Capability | Citizen | Responder | Coordinator | Admin | Notes |
| :--- | :---: | :---: | :---: | :---: | :--- |
| `POST /api/emergency/ws-ticket` | ✅ | ✅ | ✅ | ✅ | Single-use 60s ticket for WebSocket upgrade |
| `POST /api/emergency/sessions` | ✅ | ❌ | ❌ | ✅ | Citizens initiate for own paired devices |
| `GET /api/emergency/sessions/active` | Own only | Assigned | All | All | Scoped by role in `emergencySessionService` |
| `GET /api/emergency/sessions/:sessionId` | Owner | Assigned | All | All | Fully audited access |
| `PATCH /api/emergency/sessions/:sessionId/status` | Cancel/Resolve | Escalate/Resolve | All | All | Only owner/admin can cancel; rescue staff escalate |
| `POST /api/emergency/sessions/:sessionId/location` | Owner | ❌ | Admin | Admin | Live GPS updates during active emergency |
| `POST /api/emergency/sessions/:sessionId/responders` | ❌ | Self-join | Assign any | Assign any | Assigned user must hold responder or rescue role |
| `GET /api/emergency/sessions/:sessionId/historical` | ❌ | Assigned | All | All | Strict 6h window; fail-closed audit |
| `GET /api/emergency/sessions/:sessionId/audit` | ❌ | ❌ | ✅ | ✅ | Requires `emergency:audit:read` |

---

## 7. Polyglot Scaling Architecture (Future Roadmap)

For high-volume multi-node scaling across alpine Search-and-Rescue operations, TrailGuard transitions to a polyglot microservice core:

- **Go Telemetry Gateway (`services/gateway-go`):** High-throughput binary packet ingestion and high-concurrency WebSocket fan-out.
- **Rust Cryptographic Core (`crypto-rust`):** Bare-metal Ed25519 signature batch verification with zero garbage collection overhead.
- **Python Biometric Engine:** AI-driven Kalman filtering for GPS drift suppression and fall vector trajectory validation.
- **Node.js / Express Orchestrator:** Mission coordinator, RBAC enforcer, and fail-closed audit logger.
