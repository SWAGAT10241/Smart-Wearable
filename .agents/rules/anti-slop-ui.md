# Anti-Slop UI & Industrial Design Invariants

All AI agents (Google Antigravity, GitHub Copilot, Cursor, Claude Code, etc.) modifying frontend user interfaces in TrailGuard must strictly adhere to these design invariants. Never generate generic, flashy "AI-demo" templates.

---

### 1. Zero Gradient Headlines
- **Rule:** Never use multi-stop clipped gradient text (`bg-gradient-to-r ... bg-clip-text text-transparent`) for headlines.
- **Enforcement:** All primary titles and headers must use solid, high-contrast, accessible typography (`text-white` in dark mode, `text-slate-900` in light mode).

### 2. No Pinging Pill Eyebrows
- **Rule:** Do not place animated pinging dots (`animate-ping`) or rounded-full badge pills (`rounded-full border px-3 py-1`) above section headings.
- **Enforcement:** If a category or section descriptor is needed, use quiet, unbordered, uppercase small text (`text-xs font-semibold uppercase tracking-wider text-cyan-600 dark:text-cyan-400`).

### 3. No Full-Page 60 FPS Background Canvases
- **Rule:** Do not mount full-viewport canvas loops generating glowing radial gradient orbs, ambient particle fog, or continuous undulating sine waves.
- **Enforcement:** Backgrounds must be grounded, solid surfaces (`#070D1B` dark / `#F8FAFC` light) with optional static, high-performance CSS grid patterns or real product imagery.

### 4. No 3D Wireframe Terrain or Scanning Lasers
- **Rule:** Never add synthetic 3D wireframe terrain loops, cycling orange LiDAR lasers, or mock game-engine animations to product heroes.
- **Enforcement:** Use real photography, crisp CAD illustrations, or functional telemetry UI components.

### 5. Flat 1px Borders (No Spinning Conic Gradient Beams)
- **Rule:** Never use rotating conic gradient border beams (`BorderBeamCard`, `animate-border-beam`, `bg-[conic-gradient(...)]`).
- **Enforcement:** Surfaces must use single-layer cards with clean, subtle 1px borders (`border-slate-800` in dark mode, `border-slate-200` in light mode).

### 6. Concentric Corner Radius Scale (No Nested "Squircles")
- **Rule:** When nesting rounded elements inside rounded containers, always follow the mathematical concentric formula:
  $$R_{\text{inner}} = R_{\text{outer}} - \text{Padding} - \text{BorderWidth}$$
  - **Share the Center:** Inner and outer curves must share the exact same focal center of curvature to eliminate pinched, bulging, or awkward corner gaps.
  - **Count the Border:** Always subtract the 1px/2px container border width along with internal padding from the inner radius.
  - **The Exception:** When $\text{Padding} \ge R_{\text{outer}}$, the inner element is sufficiently far from the corner that it no longer shares the curve center; use clean micro radii ($4\text{px}$–$6\text{px}$) or floating pill badges (`rounded-full`). Never blindly set $R_{\text{inner}} = R_{\text{outer}}$.
- **Enforcement:**
  - Primary Card $24\text{px}$ with $16\text{px}$ padding $\to$ Inner container $R_{\text{inner}} = 24 - 16 - 1 = 7\text{px} \approx 8\text{px}$ (`rounded-md` / `rounded-lg`).
  - Secondary Card $16\text{px}$ with $10\text{px}$ padding $\to$ Inner icon box $R_{\text{inner}} = 16 - 10 - 1 = 5\text{px} \approx 6\text{px}$ (`rounded-sm` / `rounded-md`).
  - Prohibit nesting arbitrary mismatched corner radii (`rounded-3xl` > `rounded-2xl` inside small padding). Maintain calibrated concentric continuity across all surfaces.

### 7. Authentic Telemetry (No Mock Sci-Fi Arcade Jargon)
- **Rule:** Never invent arcade sci-fi HUD strings (e.g., `REC [●] LIVE LiDAR SCAN`, `GPS LOCK // 12-SATELLITE FIX`).
- **Enforcement:** Present data as serious industrial/defense hardware telemetry (e.g., `Live Device Telemetry`, `Sector IV (Mont Blanc)`, `868 MHz · 12 Locked`).

### 8. Restraint Over Opacity Stacking
- **Rule:** Avoid stacking multiple semi-transparent blur layers (`bg-white/[0.08] backdrop-blur-2xl` inside `bg-black/60`).
- **Enforcement:** Use clean, solid surface tokens defined in `frontend/src/index.css`.
