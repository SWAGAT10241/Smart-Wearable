# Ralph Loop Autonomous Problem Resolution & Rate-Limiting Protocol

**Scope:** All autonomous agents running iterative problem diagnosis, test-driven bug fixes, and continuous automated tasks.  
**Origin:** The Ralph Wiggum Loop Pattern (Geoffrey Huntley / Thoughtworks Tech Radar) adapted for safety-critical systems with strict circuit breakers.

---

## 1. Core Mechanics & Operating Philosophy

The Ralph Loop is an iterative, state-externalized autonomous execution loop designed to converge on clean, passing code through strict feedback backpressure (compilers, test suites, static analysis):

```mermaid
flowchart TD
    A["1. Ingest Scoped Problem / Failing Test"] --> B["2. Formulate Single-Hypothesis Fix"]
    B --> C["3. Apply Targeted Code Modification (<300 lines)"]
    C --> D["4. Execute Verification Gate (Backpressure)"]
    D -->|Pass| E["5. Log Success & Terminate Loop"]
    D -->|Fail: Attempt < 3| F["6. Log Error & Apply Exponential Backoff"]
    F --> A
    D -->|Fail: Attempt >= 3| G["7. HARD CIRCUIT BREAKER (Halt & Alert User)"]
```

### The 4 Foundational Pillars:
1. **Fresh Context / State on Filesystem:** Never rely on unbounded context memory. All state, failure logs, and step tracking live in persistent logs (`.agents/logs/ralph-progress.log` or conversation checklists).
2. **One Problem at a Time:** Focus on a single failing test suite, bug, or validation error per iteration. Never batch multiple unrelated fixes.
3. **Strict Verification Backpressure:** A task is never marked complete until all tier-specific verification gates (Vitest, Jest, Vite build, syntax checkers) pass with 0 errors.
4. **Zero Runaway Loops:** The loop operates under strict, deterministic rate limits, iteration caps, and timeout boundaries to prevent infinite execution and token exhaustion.

---

## 2. Rate Limits, Timeouts & Circuit Breakers (Mandatory Guardrails)

To guarantee that autonomous debugging never spins out of control or exhausts resources, all agents must strictly obey the following thresholds:

| Parameter | Limit | Enforcement & Behavior |
| :--- | :--- | :--- |
| **Max Retry Iterations** | **3 Attempts** | If a specific error or failing test is not resolved after 3 consecutive iterations, the agent must immediately trip the circuit breaker and STOP. |
| **Problem Resolution Timeout** | **10 Minutes** | The total cumulative autonomous execution time dedicated to solving a single issue cannot exceed 10 minutes. |
| **Exponential Backoff Cooldown** | **5s / 15s / 30s** | Before retrying an iteration, the agent must pause (Attempt 1 failure: 5s, Attempt 2 failure: 15s, Attempt 3 failure: 30s) to allow system resources and file handles to settle. |
| **Max Command Rate Limit** | **6 commands / min** | Never flood the terminal with rapid, repeated rebuilds or test executions without code inspection. |
| **Max Functional Diff Cap** | **<300 Lines** | If a proposed fix exceeds 300 functional lines, it violates the Atomic PR rule and must be broken down before execution. |

---

## 3. Circuit Breaker Behavior (`[RALPH-HALT]`)

When any limit is breached (3 consecutive failed attempts or 10-minute timeout):
1. **Immediate Cessation:** The agent MUST immediately cease all file writes, edits, and shell commands.
2. **Safe Rollback / Clean Working Tree:** Revert speculative unverified changes so the codebase remains in a known, stable state.
3. **Structured Diagnostic Report:** Emit a concise markdown diagnostic summary containing:
   - Root Cause Hypothesis & Error Log snippet.
   - Summary of the 3 attempted strategies that failed.
   - Exact blocking barrier and recommended human decision.
4. **User Alert:** Hand off control to the human developer with the `[RALPH-HALT]` tag.

---

## 5. Parallel Sub-Agent Verification Architecture

To achieve rapid feedback without cluttering main agent context or exhausting token windows, the Ralph Loop delegates testing across specialized sub-agents:

```mermaid
flowchart TD
    Coord["Ralph Loop Coordinator (Parent Agent)"]
    Coord -->|"Invoke in Parallel"| SA1["Subagent: frontend-verifier<br/>(vitest + vite build)"]
    Coord -->|"Invoke in Parallel"| SA2["Subagent: backend-verifier<br/>(jest security & auth)"]
    Coord -->|"Invoke in Parallel"| SA3["Subagent: mobile-verifier<br/>(check-syntax.js)"]
    
    SA1 -->|"Exit Code + Failure Line"| Coord
    SA2 -->|"Exit Code + Failure Line"| Coord
    SA3 -->|"Exit Code + Failure Line"| Coord
```

### Sub-Agent Operational Rules:
1. **Lightweight Model Tier:** Test subagents run on `flash` or `flash_lite` to maximize execution speed and eliminate unnecessary latency.
2. **Read-Only Sandbox:** Verification subagents never edit source files; their sole role is running verification commands and parsing error outputs.
3. **Structured Reporting:** Each subagent returns a concise JSON/Markdown report: `status` (PASS/FAIL), `failedSuites`, `failingAssertions`, and `durationMs`.
4. **Failure Aggregation:** The coordinator consumes all 3 reports simultaneously. If any test fails, attempt count increments and exponential backoff triggers before the next loop pass.

