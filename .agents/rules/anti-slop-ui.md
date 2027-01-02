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
  - **The Cap & Exception:** When $\text{Padding} \ge R_{\text{outer}}$ or gaps are large, stop at half the outer radius ($R_{\text{outer}} / 2$) or use micro radii ($4\text{px}$–$6\text{px}$) or pill badges (`rounded-full`). Never blindly set $R_{\text{inner}} = R_{\text{outer}}$.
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

---

### 9. Leading Formula & Tall x-Height Calibration
- **Rule:** Control text rhythm using explicit leading tokens (`1.2` display headings, `1.35` card titles, `1.55–1.65` body prose, `1.45` monospace telemetry), compensating manually for typefaces with large x-heights (`Inter`, `JetBrains Mono`).
- **Enforcement:** Use semantic leading variables (`--leading-tight`, `--leading-snug`, `--leading-normal`, `--leading-relaxed`, `--leading-mono`) in `frontend/src/index.css`.

### 10. Motion Timing & High-Frequency Restraint
- **Rule:** Respect the Doherty threshold (`<= 400ms`) and keep purposeful UI motion within `100–400ms`. Never animate high-frequency (`100x/day`) controls such as command menus, tab switches, or dense list rows.
- **Enforcement:** Cap interactive transitions at `duration-120` to `duration-300` (prohibit `duration-700+` on interactive chrome) and honor `prefers-reduced-motion`.

### 11. Surface & Divider Restraint (7 Swaps)
- **Rule:** Reduce visual line noise by preferring layout spacing (`gap`) and tonal surface shifts (`--surface-card` vs `--surface-elevated`) over nested boxes.
- **Enforcement:** Keep structural borders to one edge when adjacent, use horizontal-only borders in tables, fade subtle dividers (~8%), align row dividers with text labels rather than icons, reserve focus/selection outlines for active items, and keep form input edges at `>= 3:1` contrast.

### 12. Seven Required UI States
- **Rule:** Design beyond the happy path across every interactive screen: **Empty**, **Loading**, **Error**, **Success**, **Disabled**, **Offline**, and **Skeleton**.
- **Enforcement:** Provide next-step guidance in empty/error states, non-blocking offline status (`OfflineBanner`), accessible status feedback (`role="status"` / `role="alert"`), and network-driven skeleton loaders.

### 13. Touch Target Floor & CTA Restraint
- **Rule:** Mobile touch targets must measure at least `44px` (`min-h-11` / `h-11 w-11` on `<sm` viewports) and avoid competing primary CTAs in the same viewport.
- **Enforcement:** Audit icon-only buttons, header links, and modal close controls at `390x844` so interactive targets never drop below `44px` on touch screens.

---

### 14. Zero Sideways Jump (`scrollbar-gutter: stable`)
- **Rule:** Reserve the scrollbar lane at the document root (`html { scrollbar-gutter: stable; }`) so switching between short and long tabs/routes or locking scroll in modals never causes a ~15px horizontal layout shift. (`DhkseMYIz3m`)

### 15. Dark Mode Optical Weight & Soft Contrast
- **Rule:** Light text bleeds visually on dark backgrounds. Avoid pure `#FFFFFF` text on pure `#000000`; use soft off-white (`oklch(0.92 0.006 240)` / `#E6E6E6`) on deep charcoal (`#0D1117`/`#161B22`) and subtly reduce optical body font-weight (`360–380` on variable fonts or crisp font-smoothing) in dark mode so body copy matches light-mode visual stroke thickness. (`DhjcrqBgggr`)

### 16. Dialog Focus Restoration & 400% Zoom Reflow
- **Rule:** Every modal or dialog (`role="dialog"`) must capture the invoking element (`document.activeElement`) on open and restore focus to it on close/Escape (`useDialogFocusRestore`). Keep all pages legible and horizontally unbroken at `400%` browser zoom (`320px` CSS width). (`Part 6 #24`, `Part 7 #12`)

### 17. Accessible Chart Summaries & Form Autofill
- **Rule:** Every data visualization (`ChartCard`) must expose a plain-language summary (latest value, min/avg/max range, reading count) for assistive tech and quick scanning (`Part 8 #9`). User-facing form inputs should carry explicit semantic `autoComplete` tokens (`email`, `current-password`, `new-password`, `name`, `tel`, `one-time-code`), or `autoComplete="off"` when no standard token applies (such as custom height/weight metrics). (`Part 8 #10`)

### 18. GPU-Composited Animation & `content-visibility: auto`
- **Rule:** Animate strictly with `transform` and `opacity` (and hardware-composited `clip-path` only where explicitly justified in `motion-standards.md`; never layout-thrashing `width`, `height`, `top`, `left` in continuous keyframes), and apply `content-visibility: auto` (`.tg-cv-auto`) on long below-the-fold sections to keep initial render fast. (`Part 7 #9`, `Part 8 #7`)

### 19. Apple-Only Liquid Glass Policy (Non-Apple Stays Matte)
- **Rule:** Liquid glass treatments (translucent lens tab pills, progressive `0 → 20px` blur headers, frosted floating bars) are **strictly restricted to Apple devices only** (iPhone, iPad, macOS, visionOS) and **must NOT appear on Android, Windows, Linux, or non-Apple browsers**. (`@samajhgaya.tech` Part 2 `DhoFRd0xijT`)
- **Platform Gating (Zero Leakage):**
  - **Mobile (`mobile/` — React Native / Expo):** Gate strictly behind `Platform.OS === "ios"`. Android (`Platform.OS === "android"`) must render crisp, solid matte surfaces with zero liquid-glass blur or lens distortion. Note: native `expo-blur` requires explicit user approval before installation.
  - **Web (`frontend/`):** Gate via explicit Apple platform detection (`data-platform="apple"` set for iOS/iPadOS/macOS, or `@supports (-webkit-touch-callout: none)` for iOS Safari/WebKit specifically). **NEVER** gate liquid glass on generic `@supports (backdrop-filter: blur(...))`, because Chrome on Android/Windows/Linux also supports `backdrop-filter`.
- **Background Rule:** Only layer liquid glass over rich content (maps, photography, or colored gradients) — never over plain white or flat charcoal pages/cards.
- **Accessibility Fallbacks:** Respect `@media (prefers-reduced-transparency: reduce)` (fall back immediately to solid matte surface tokens) and `@media (prefers-reduced-motion: reduce)` (disable morph/lens transitions).
- **Cross-Platform Split:** Functional safety micro-interactions — including **Hold to confirm** (`1s` fill, drain on early release), **Search expand**, **Origin-aware menu**, and subtle **Toggle squash** — ship across **all** platforms (Web, iOS, and Android) using each platform's standard matte or Apple-glass surface.

### 20. 4-Number Dashboard Spacing System (Pure `rem`)
- **Rule:** When a dashboard feels cluttered, fix spacing hierarchy before touching colors or features. Apply **4 canonical numbers** consistently across every view (`Dashboard`, `History`, `Activity`, `Settings`, `Docs`, modals) using pure `rem` tokens (`@tamimalarafat` `DhqerzKh5Qh`):
  - **`0.5rem` (`8px` · `--space-2` · `gap-2`):** Inside a single group (icon + label, title + badge, paired action controls).
  - **`0.75rem` (`12px` · `--space-3` · `gap-3` / `space-y-3`):** Between groups (cards in a grid, stacked rows, toolbar clusters, form fields).
  - **`1rem` (`16px` · `--space-4` · `p-4`):** Around content inside cards, panels, and mobile viewports (`--card-padding`, `--page-padding-mobile`).
  - **`1.5rem` (`24px` · `--space-6` · `gap-6` / `space-y-6` / `mt-6`):** Before a new major section starts (`--page-section-gap`).
- **Enforcement:** Avoid arbitrary fractional structural gaps (`gap-2.5`, `gap-3.5`, `space-y-3.5`, `var(--space-3-5)`) on dashboard/card layouts so visual grouping stays unmistakable and developers stop guessing.

### 21. Size-Based Headline Letter-Spacing Scale (`DhcrGufM57h`)
- **Rule:** Do not apply a blunt negative `tracking-tight` / `tracking-[-0.03em]` across all headline sizes. Scale `letter-spacing` by font size using semantic `--tracking-*` tokens in `frontend/src/index.css` (modeled on Apple's measured optical curve, tuned gently by eye for Inter):
  - `80px`: `-0.015em` (`--tracking-80`), `56px`: `-0.005em` (`--tracking-56`), `48px`: `-0.003em` (`--tracking-48`)
  - `40px`: `0em` (`--tracking-40`)
  - `32px`: `+0.004em` (`--tracking-32`), `28px`: `+0.007em` (`--tracking-28`), `24px`: `+0.009em` (`--tracking-24`), `21px`: `+0.011em` (`--tracking-21`), `19px`: `+0.012em` (`--tracking-19`)
