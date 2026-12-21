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
