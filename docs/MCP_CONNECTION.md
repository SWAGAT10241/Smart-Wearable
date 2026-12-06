# TrailGuard / SWAAS — MCP, Agent Rules & Knowledge Graph Guide

**Agent Directives:** [AGENTS.md](../AGENTS.md) · [CLAUDE.md](../CLAUDE.md) · [GEMINI.md](../GEMINI.md) · [.github/copilot-instructions.md](../.github/copilot-instructions.md)

---

## 1. Configured MCP Servers in Repo

Editor/CLI MCP configurations are checked in for VS Code, Cursor, and Codex:

| Tool | Config File | Configured MCP Server |
| :--- | :--- | :--- |
| **VS Code** | [.vscode/mcp.json](../.vscode/mcp.json) | `designmd` (`npx -y designmd-mcp`) |
| **Cursor** | [.cursor/mcp.json](../.cursor/mcp.json) | `designmd` (`npx -y designmd-mcp`) |
| **Codex** | [.codex/config.toml](../.codex/config.toml) | `designmd` (`npx -y designmd-mcp`) |

The `designmd` server expects `DESIGNMD_API_KEY` in its `env` block. Never commit personal or production API keys in plaintext when adding new MCP servers.

---

## 2. `.agents/` Customization Structure

| Path | Purpose |
| :--- | :--- |
| [.agents/rules/](../.agents/rules) | Persistent workspace rules: `guardrails.md`, `graphify.md`, `pr-workflow.md`, `pre-deployment-security.md`, `no-circular-dependencies.md`, `anti-slop-ui.md`, `color-standards.md`, `photo-driven-hero-design.md`, `ralph-loop.md` |
| [.agents/skills/](../.agents/skills) | Installed agent skills (`playwright`, `security-audit`, `impeccable`, `awesome-design`, `taste-skill`, `matt-pocock-ts`, etc.) |
| [.agents/hooks.json](../.agents/hooks.json) | Hook configuration backed by [.agents/scripts/critical-section-guard.js](../.agents/scripts/critical-section-guard.js) (logs violations to `.agents/logs/guardrail-audit.log`) |
| [.agents/config/ralph-loop.json](../.agents/config/ralph-loop.json) | Retry/circuit-breaker limits (max 3 attempts, 10-minute cap, 5s/15s/30s backoff) |

GitHub-native agent profiles and instructions also live in [.github/agents/](../.github/agents) (`ci-failure-fixer.agent.md`, `pr-preflight.agent.md`, `security-triage.agent.md`).

---

## 3. Knowledge Graph (`graphify-out/`)

TrailGuard maintains a pre-built codebase knowledge graph at [graphify-out/](../graphify-out):
- **Wiki index (human/agent navigation):** [graphify-out/wiki/index.md](../graphify-out/wiki/index.md)
- **Summary report:** [graphify-out/GRAPH_REPORT.md](../graphify-out/GRAPH_REPORT.md)
- **Graph data:** `graphify-out/graph.json`

### Workflow Commands
- Query a topic before grepping: `graphify query "<question>"`
- Trace relationships: `graphify path "<A>" "<B>"`
- Explain a concept/node: `graphify explain "<concept>"`
- Refresh after code changes (AST-only): `graphify update .`

*(If local Python lacks `blake2b` in `hashlib`, browse [graphify-out/wiki/index.md](../graphify-out/wiki/index.md) directly instead of the CLI.)*
