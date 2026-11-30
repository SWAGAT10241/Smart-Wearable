# Strict No-Circular-Dependencies & Architectural Layering Rule

All AI agents (Google Antigravity, GitHub Copilot, Cursor, Claude Code, etc.) and human developers modifying code across TrailGuard must strictly adhere to this rule. Circular dependencies are strictly prohibited across all tiers.

---

### 1. The Core Law: Strict Directed Acyclic Graph (DAG)
- **Zero Circular Tolerance:** Code dependencies must always flow strictly downstream in one direction. Any circular reference cycle (`A → B → A` or `A → B → C → A`), whether via static `import` or dynamic `import()`, is a fatal architectural violation.
- **Enforcement:** Actively enforced by `.dependency-cruiser.cjs` with rule `no-circular` (severity: `error`).

---

### 2. Frontend Strict Layering Hierarchy

Every module in `frontend/src` belongs to a specific hierarchical tier and may ONLY import from lower tiers:

```
Level 4: Application Root (App.jsx, main.jsx)
   ↓ imports
Level 3: Page Containers (pages/*)
   ↓ imports
Level 2: Domain & Layout Components (components/app/*, components/dashboard/*, etc.)
   ↓ imports
Level 1: Core Primitives & State (context/*, lib/*, components/ui/*)
   ↓ imports
Level 0: Leaf Utilities & Configs (utils/*, config/*) [CANNOT IMPORT FROM ANY LEVEL ABOVE]
```

#### Layer Constraints:
1. **Level 0 (Leaf Utilities — `utils/*`, `config/*`):**
   - MUST remain pure leaf nodes with zero dependencies on higher layers.
   - NEVER import from `pages/*`, `components/*`, or `context/*`.
2. **Level 1 (Contexts & Libs — `context/*`, `lib/*`):**
   - May only import Level 0 utilities or React core.
   - NEVER import UI components or pages.
3. **Level 2 (Components — `components/*`):**
   - Layout components (`AppLayout`, `Sidebar`, `MobileNav`) and reusable UI must NEVER import from `pages/*`.
4. **Level 3 (Pages — `pages/*`):**
   - Pages compose components and state.
   - Sibling pages MUST NEVER import each other directly.
5. **Level 4 (Root — `App.jsx`):**
   - Mounts routes and providers. No lower module may ever import `App.jsx`.

---

### 3. Inversion-of-Control Registry Pattern (Avoiding Cycles)
When a utility or lower-layer component needs to interact with higher-layer assets (such as dynamic route prefetching or service routing):
- **PROHIBITED:** Directly importing page modules inside utility or component files (`const loaders = { "/dashboard": () => import("../pages/Dashboard") }`).
- **MANDATORY PATTERN:** Use an **Inversion-of-Control (IoC) Registry**. The utility defines an empty registry (`registerRouteLoader(path, loader)`) and higher-layer entry points (`App.jsx`) register the concrete dynamic loaders during bootstrap.

---

### 4. Verification Gate
Before staging or committing any frontend or architectural modifications:
```bash
npx --yes dependency-cruiser@18.8.0 --config .dependency-cruiser.cjs backend/server.js frontend/src mobile/src
```
Must pass with **0 dependency violations**.
