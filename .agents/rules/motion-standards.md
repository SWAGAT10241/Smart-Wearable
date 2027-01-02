# Motion & Kinetic Choreography Standards (10 Principles)

All frontend UI motion in TrailGuard must follow these 10 classical-turned-tactical UI animation principles while strictly obeying [anti-slop-ui.md](anti-slop-ui.md) and `@media (prefers-reduced-motion: reduce)`.

---

### 1. Squash & Stretch (Tactile Compliance)
- **Rule:** Interactive controls and telemetry bars use subtle volume-preserving deformation on impact/press (`scaleX(1.03) scaleY(0.96)` on `:active`, rebounding via spring curve) rather than rigid linear scaling.
- **Limit:** Keep distortion subtle ($\le 4\%$) so typography and clinical readouts stay sharp.

### 2. Anticipation / Wind-Up
- **Rule:** Modals, command palettes, and high-stakes confirmation actions begin from a subtle pre-pose (`scale(0.96) translateY(8px)`) or micro-compress detent before springing into focus.

### 3. Staging the Focus
- **Rule:** Direct attention hierarchically. Primary views enter with calibrated stagger (`40ms–55ms` per card/section), and overlays dim background context (`backdrop-blur-md` + dark scrim) so critical alerts (`FallAlertModal`, `SearchModal`) command immediate focus.

### 4. Pose to Pose
- **Rule:** Define explicit start (`@starting-style` / exit keyframes) and end states for modals, tabs, and route transitions (`@view-transition`). Never mount overlays abruptly with zero keyframe pose or reference undefined utility classes.

### 5. Follow Through & Overlapping Action
- **Rule:** Child elements settle slightly after their parent container (`+30ms–60ms` delay): card chassis lands first, inner telemetry displays/charts draw in second, and metadata/timestamps settle last.

### 6. Slow In, Slow Out (Asymmetric Easing)
- **Rule:** Never use `linear` for UI state transitions.
  - **Enter / Expand:** Fast initial impulse with long exponential settle (`--ease-snappy-spring` or `cubic-bezier(0.16, 1, 0.3, 1)`).
  - **Exit / Dismiss:** Quick acceleration out (`--ease-exit: cubic-bezier(0.4, 0, 1, 1)`), shorter duration than entry.

### 7. Moving in Arcs
- **Rule:** Floating popovers (`NotificationBell`, `ProfileMenu`), indicator pills, and alert badges enter along subtle diagonal/curved arcs (combining X+Y offset or curved CSS keyframes) instead of sterile straight-line vertical slides.

### 8. Secondary Action
- **Rule:** Primary interactions trigger restrained secondary feedback: card hover gently nudges the sensor icon box (`translateY(-1px) scale(1.04)`), active tabs glide their pill/rail, and live packets trigger `.animate-telemetry-flash` on the numeric readout.

### 9. Snappy Timing
- **Rule:** Tactical tools feel instantaneous. Keep micro-interactions and chart transitions between `120ms` and `220ms` (`--dur-fast: 120ms`, `--dur-snappy: 180ms`, `--dur-base: 240ms`). Never leave interactive bar/gauge transitions at `400ms–500ms+`.

### 10. Exaggerated Feedback (Restrained & Purposeful)
- **Rule:** Reserve expressive emphasis for state changes that matter (active SOS/Fall triage, live telemetry updates, tactile press detents). Strictly prohibit AI-slop loops (`animate-ping` pill eyebrows above headings, 60 FPS background canvas orbs, or spinning conic borders).

---

### 11. GPU-Only Compositing (`transform` & `opacity`)
- **Rule:** Animate exclusively via `transform` and `opacity` (plus `clip-path` only when hardware-composited). Never keyframe-animate layout geometry (`width`, `height`, `margin`, `padding`, `top`, `left`) on interactive surfaces. (`Part 8 #7`)

---

### 12. Named Microinteraction Catalog (`Dhhvf5OPSLj` + TrailGuard Safety UI)
Use explicit pattern names in specs and PRs so tactile motion stays intentional and testable:
1. **Search expand** — Compact search trigger smoothly scales/expands into focused palette (`SearchModal`).
2. **Skeleton handoff** — Exact geometry match from `Skeleton` placeholder into hydrated card (`opacity` crossfade, zero CLS).
3. **Tab pill glide** — Active filter/tab pill glides via `transform` or shared indicator rather than jarring color snap.
4. **Toggle squash** — Micro press detent (`scaleX(1.03) scaleY(0.96)`) on `:active` for tactile confirmation.
5. **Origin-aware menu** — Popovers/menus (`ReadinessMenu`, `NotificationBell`) scale out from their anchor edge (`transform-origin: top right`).
6. **Magnetic button** — Subtle desktop-only micro-nudge within container bounds (disabled on touch & `prefers-reduced-motion`).
7. **Button to progress** — Primary submit buttons morph cleanly into inline progress/spinner state without shifting width.
8. **Velocity tilt** — Reserved strictly for non-clinical showcase cards (`Motion3DCard`), never telemetry readouts.
9. **Hold to confirm** — High-risk safety/destructive triggers (e.g., SOS cancel or unpair confirmation) guard against accidental taps with progressive fill or delayed undo window.
10. **Tactile state pulse** — Discrete one-shot feedback pulse on state commit (never infinite decorative glow).

---

### 13. Platform-Scoped Liquid Glass & Part 2 Patterns (`DhoFRd0xijT`)
Use this matrix to keep Apple-only liquid glass strictly separated from cross-platform functional motion:

| Pattern | Scope | Platform Gating |
| :--- | :--- | :--- |
| **Liquid glass pill / lens** | **Apple devices only** | `Platform.OS === "ios"` (`mobile/`) / `data-platform="apple"` (`frontend/`). Solid matte on Android, Windows, Linux. |
| **Progressive blur header (`0 → 20px`)** | **Apple devices only** (over map/photo/scroll content) | Same strict Apple gating; solid sticky header elsewhere. |
| **Island morph (status pill → live card)** | **Apple devices glass / cross-platform layout** | Glass styling Apple-only; matte surface on non-Apple. |
| **Hold to confirm (`1s` fill, drain on release)** | **All platforms** (Web, iOS, Android) | Cross-platform safety guard (`FallAlertModal`, `Unpair Device`). |
| **Search expand / Origin-aware menu / Toggle squash** | **All platforms** (Web, iOS, Android) | Cross-platform GPU-only (`transform` + `opacity`). |
| **Momentum projection / Rubber banding / Specular tilt** | **Skip on telemetry UI** | Do not apply tilt or physics gimmicks to clinical safety readouts. |

- **Zero Leakage:** Never use bare `@supports (backdrop-filter: blur(...))` to gate liquid glass; always honor `prefers-reduced-transparency: reduce` and `prefers-reduced-motion: reduce`.
