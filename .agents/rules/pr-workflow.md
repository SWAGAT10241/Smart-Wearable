# Small Atomic PR & Branching Workflow Rule

All AI agents and developers working on SWAAS / TrailGuard must follow this disciplined pull request (PR) workflow. Monolithic mega-PRs are strictly prohibited.

---

### 1. Atomic Scope (One Feature or Bugfix per PR)
- **Rule:** Every pull request must address a single, well-defined objective (e.g., one UI component refinement, one security endpoint fix, one test suite addition).
- **Size Cap:** Aim for small, reviewable PRs (under 300 lines of functional diff whenever possible). Do not bundle unrelated refactors, styling overhauls, and backend changes into one massive PR.

### 2. Mandatory Verification Before Opening a PR
- **Rule:** Before staging and proposing changes for a PR, all automated test suites must pass cleanly:
  - Frontend: `cd frontend && ./node_modules/.bin/vitest run && ./node_modules/.bin/vite build`
  - Backend: `cd backend && ./node_modules/.bin/jest`
  - Zero test failures and zero lint/syntax errors required.

### 3. Clear Branch Naming Convention
- Feature branches: `feat/<feature-name>` (e.g., `feat/dew-drop-contrast`)
- Bugfix branches: `fix/<bug-name>` (e.g., `fix/dark-mode-status-pill`)
- Refactor branches: `refactor/<target>` (e.g., `refactor/sidebar-tokens`)
- Documentation / rules: `docs/<topic>` (e.g., `docs/security-checklist`)

### 4. Step-by-Step Cycle: Plan → Work → Review → PR
1. **Plan:** Present clear plan to user and get explicit approval.
2. **Work:** Implement the focused change cleanly within its designated boundary.
3. **Review & Test:** Execute tests and verify zero regressions.
4. **PR Hand-off:** Provide the exact git commands for the developer to commit, push, and open a small, reviewable PR.
