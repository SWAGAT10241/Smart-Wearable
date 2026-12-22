# TrailGuard / SWAAS — Visual Design System & UI Architecture

**Project:** SWAAS (Smart Wearable Assistance & Alert System) / TrailGuard  
**Design Philosophy:** Tactical Alpine Command · Industrial Telemetry · Apple Continuous Curvature  
**Compliance Standard:** Anti-Slop Invariants · Strict OKLCH & Hex Exclusivity · Concentric Corner Radius  

---

## 1. System Overview & Philosophy

TrailGuard / SWAAS is a safety-critical smart wearable ecosystem designed for alpine hikers, lone search-and-rescue teams, and vulnerable individuals operating in remote, hostile environments.

The visual design language reflects this mission:
- **Tactical Alpine Command:** Clean, high-contrast, distraction-free surfaces inspired by avionics, precision field instruments, and modern search-and-rescue command centers.
- **Continuous Curvature:** Mathematically calibrated concentric corner radii eliminating corner bunching and visual dissonance.
- **Zero-Slop Execution:** Strictly avoiding generic "AI-generated" tropes (no multi-stop clipped gradient headlines, no spinning conic border beams, no pinging pill eyebrows, no 60 FPS full-page canvas background orbs, and no fake arcade sci-fi HUD jargon).
- **Perceptual Uniformity:** Complete dynamic color palette built exclusively in the **OKLCH** color space for identical perceived contrast across light and dark modes.

---

## 2. The Concentric Corner Radius System (Nested Corners)

When placing a rounded element inside a rounded container, using identical corner radii creates an optical illusion of pinched, bulging, or distorted corners. To achieve harmonious, professional curvature, the system enforces the **Concentric Corner Radius Principle**.

```
+--------------------------------------------------------+
| Outer Container  (Radius = R_outer)                    |
|    +----------------------------------------------+    |
|    | Padding (P)                                  |    |
|    |    +------------------------------------+    |    |
|    |    | Inner Element (Radius = R_inner)   |    |    |
|    |    |                                    |    |    |
|    |    +------------------------------------+    |    |
|    +----------------------------------------------+    |
+--------------------------------------------------------+
```

### The Universal Concentric Formula

$$R_{\text{inner}} = \max\left(0, R_{\text{outer}} - P_{\text{padding}} - B_{\text{border}}\right)$$

Where:
- $R_{\text{outer}}$ is the border-radius of the parent container.
- $P_{\text{padding}}$ is the uniform internal padding between the container and child.
- $B_{\text{border}}$ is the border-width of the container (typically $1\text{px}$ or $2\text{px}$).

---

### The Three Golden Invariants

#### Invariant 1: Share the Center
Concentric curves must share the exact same focal center of curvature $(x_0, y_0)$. If $R_{\text{inner}} = R_{\text{outer}}$, the inner curve's center is displaced diagonally inward by the padding distance, causing the visual gap in the corner to become tighter than along the edges (the "pinched corner" defect). By subtracting padding from the outer radius, the corner gap remains mathematically identical to the side margins.

#### Invariant 2: Count the Border
The visual outer boundary includes the card's border stroke. In CSS, `box-sizing: border-box` places the border along the outer perimeter. If you have an outer radius of $24\text{px}$, internal padding of $16\text{px}$, and a $1\text{px}$ border, failing to subtract the border leaves an uneven $1\text{px}$ distortion:
$$R_{\text{inner}} = 24\text{px} - 16\text{px} - 1\text{px} = 7\text{px} \approx 8\text{px}$$

#### Invariant 3: The Exception ($\text{Padding} \ge R_{\text{outer}}$)
When the internal padding is greater than or equal to the outer radius ($P \ge R_{\text{outer}}$), the mathematical subtraction yields $\le 0\text{px}$. In this state:
- The inner element is positioned completely beyond the curvature zone of the parent container.
- It no longer shares the parent's corner focal center.
- **Rule:** Do NOT keep the inner element at $0\text{px}$ square unless explicitly desired. Instead, assign an independent micro-radius ($4\text{px}$ to $6\text{px}$) or a floating pill shape (`rounded-full` / $9999\text{px}$). Never blindly set $R_{\text{inner}} = R_{\text{outer}}$.

---

### Standard Token Radius Matrix

The following tokens are codified in `frontend/src/index.css`:

| Token | CSS Variable | Value | Purpose / Usage |
| :--- | :--- | :--- | :--- |
| **Micro / Chip** | `--radius-xs` | `4px` | Keyboard shortcuts (`<kbd>`), micro badges, subtle status chips |
| **Small / Badge** | `--radius-sm` | `6px` | Status badges, compact inner icon boxes, secondary tag pills |
| **Concentric Inner** | `--radius-md` | `8px` | **Primary inner element radius** inside $20\text{px}$–$24\text{px}$ cards with $12\text{px}$–$16\text{px}$ padding |
| **Interactive** | `--radius-lg` | `12px` | Primary action buttons, input fields, search modals, secondary cards |
| **Medium Surface** | `--radius-xl` | `16px` | Sub-panels, floating popovers, secondary card chassis |
| **Primary Card** | `--radius-card` | `24px` | Main dashboard cards (`StatCard`, `RecentEventsCard`, `LiveLocationCard`) |
| **Pill / Circular** | `--radius-full` | `9999px` | Round action pills, user avatars, live status beacon indicators |

#### Pre-Calculated Concentric Pairs

- **Primary Dashboard Cards ($24\text{px}$ outer, $16\text{px}$ padding):**
  $$R_{\text{inner}} = 24\text{px} - 16\text{px} - 1\text{px} = 7\text{px} \implies \text{Use } \mathbf{8\text{px}}\text{ (rounded-md / var(--radius-card-inner))}$$
- **Compact Cards / Dialogs ($16\text{px}$ outer, $10\text{px}$ padding):**
  $$R_{\text{inner}} = 16\text{px} - 10\text{px} - 1\text{px} = 5\text{px} \implies \text{Use } \mathbf{6\text{px}}\text{ (rounded-sm)}$$
- **Dense Sub-Panels ($12\text{px}$ outer, $8\text{px}$ padding):**
  $$R_{\text{inner}} = 12\text{px} - 8\text{px} - 1\text{px} = 3\text{px} \implies \text{Use } \mathbf{4\text{px}}\text{ (rounded-xs)}$$

---

## 3. Color Space Architecture (OKLCH & Hex Exclusivity)

All styling in TrailGuard adheres to the **Zero HSL / OKLCH Exclusivity** rule defined in [.agents/rules/color-standards.md](.agents/rules/color-standards.md) and the comprehensive [COLOR_THEORY.md](COLOR_THEORY.md).

### Why OKLCH?
Unlike legacy sRGB and HSL models, **OKLCH (CSS Color Module Level 4)** is mathematically perceptually uniform:
- Lightness ($L = 0.70$) possesses identical perceived luminance whether the hue is emerald green ($H = 155$), altimetry cyan ($H = 230$), amber warning ($H = 85$), or SOS crimson ($H = 25$).
- Contrast ratios never degrade when switching between Dark and Light modes.
- Alpha blending is clean, predictable, and free from muddy gray midtones.

### Palettes & Semantic Roles

#### Layer 1: Primitives (`frontend/src/index.css`)
```css
/* Base Canvas Surfaces */
--surface-dark-root: #070D1B;   /* Deep Night Tactical Alpine Canvas */
--surface-light-root: #F8FAFC;  /* Daylight Alpine Field */

/* Emerald Hue (H = 155) - Vitality, Nominal Status, Brand Accent */
--color-primary-500: oklch(0.65 0.19 155);
--color-primary-600: oklch(0.58 0.17 155);

/* Sky/Altimetry Hue (H = 230) - Telemetry Traces, Barometer, Coordinates */
--color-secondary-500: oklch(0.65 0.18 230);

/* SOS Red Hue (H = 25) - High Risk, Critical Fall, Unresponsive Alert */
--color-red-500: oklch(0.62 0.24 25);

/* Warning Amber Hue (H = 85) - Battery Caution, Degraded Signal, Advisory */
--color-yellow-500: oklch(0.72 0.18 65);
```

#### Layer 2: Semantics
- Surfaces: `--surface-canvas`, `--surface-card`, `--surface-elevated`
- Text: `--text-primary`, `--text-secondary`, `--text-muted`
- Borders: `--border-subtle`, `--border-default`, `--border-strong`
- States: `--status-nominal`, `--status-warning`, `--status-critical`

### Forbidden Formats
- ❌ **No `hsl()` or `hsla()`:** Strictly banned due to severe non-uniformity.
- ❌ **No ad-hoc `rgba()` strings:** Use `oklch(L C H / alpha)`.
- ❌ **No inline color hacking:** All colors must reference theme CSS tokens or Tailwind utility classes.

---

## 4. Typography & Telemetry Data Presentation

TrailGuard utilizes a dual-typeface strategy optimized for situational awareness and high stress readability:

### Typefaces
- **Primary Interface Font:** `Inter`, system-ui (`font-sans`) — High-legibility grotesque sans-serif with tall x-height, clear apertures, and neutral tone.
- **Precision Telemetry Font:** `JetBrains Mono`, monospace (`font-mono`) — Monospaced font featuring fixed tabular numbers (`tabular-nums`) to prevent layout jitter during live sensor streaming.

### Numerical Readout Invariant
All dynamic numerical telemetry (Heart Rate `BPM`, Oxygen `SpO2 %`, GPS Coordinates `LAT/LON`, Acceleration `G`, Barometric Pressure `hPa`) **must** be rendered in `font-mono` with `tabular-nums`.

```jsx
// Correct: Tabular, jitter-free numerical readout
<span className="font-mono text-2xl font-bold tabular-nums text-white">
  {heartRate} <span className="text-xs font-normal text-slate-400">BPM</span>
</span>
```

---

## 5. Spacing, Rhythm & Layout Grid

TrailGuard follows an **8-point spatial rhythm** with 4-point micro-increments:

| Spacing Token | Pixels | Application |
| :--- | :--- | :--- |
| `space-1` | `4px` | Micro gaps between inline icons and text labels |
| `space-2` | `8px` | Gap between tight list items, chip margins |
| `space-3` | `12px` | Compact button padding, sub-element gaps |
| `space-4` | `16px` | **Standard container padding** inside dashboard cards |
| `space-6` | `24px` | Grid gutter between primary dashboard cards |
| `space-8` | `32px` | Section margins, header-to-body spacing |
| `space-12` | `48px` | Page-level major layout block separation |

---

## 6. Anti-Slop Industrial Design Invariants

To maintain institutional grade quality, the frontend strictly enforces the 8 rules from [.agents/rules/anti-slop-ui.md](.agents/rules/anti-slop-ui.md):

1. **Zero Gradient Headlines:** No multi-color gradient clipped text. Primary headings are solid, high-contrast text (`text-white` dark / `text-slate-900` light).
2. **No Pinging Pill Eyebrows:** No animated pulsing dots or round pill badges above headings. Use quiet, unbordered, uppercase small text (`text-xs font-semibold uppercase tracking-wider text-cyan-500`).
3. **No 60 FPS Ambient Background Orbs:** Backgrounds are solid tactical surfaces (`#070D1B` / `#F8FAFC`), not spinning canvas animations.
4. **No Synthetic 3D Terrain or Mock LiDAR Lasers:** Use authentic SVG vector charts, precision sparklines, or functional MapLibre GL mapping.
5. **Flat 1px Borders:** Subtle, single-layer 1px borders (`border-slate-800` dark / `border-slate-200` light). No rotating rainbow conic borders.
6. **Concentric Curvature:** Full mathematical nested corner enforcement ($R_{\text{inner}} = R_{\text{outer}} - P - B$).
7. **Authentic Telemetry:** Serious industrial/defense terminology. No arcade sci-fi jargon (e.g., use `Sector IV (Mont Blanc) · 868 MHz LoRa Lock`, never `HYPER-SCAN MATRIX ENGAGED`).
8. **Restraint Over Opacity Stacking:** Solid, crisp surface tokens rather than layers of blurry stacked translucent sheets.

---

## 7. Component Reference Catalog

| Component | Path | Outer Radius | Padding | Inner Radius | Verification |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `StatCard` | `src/components/StatCard.jsx` | `24px` (`--radius-card`) | `16px` | `8px` (`--radius-card-inner`) | Recessed sensor display screen |
| `RecentEventsCard` | `src/components/dashboard/RecentEventsCard.jsx` | `24px` (`--radius-card`) | `16px` | `8px` (`--radius-card-inner`) | Incident rows & empty states |
| `LiveLocationCard` | `src/components/dashboard/LiveLocationCard.jsx` | `24px` (`--radius-card`) | `16px` | `8px` (`--radius-card-inner`) | Map container & telemetry strip |
| `Sidebar` | `src/components/Sidebar.jsx` | `12px` (`rounded-xl`) | `10px` | `6px` (`rounded-md`) | Wearable status icon chassis |
| `SearchModal` | `src/components/common/SearchModal.jsx` | `16px` (`rounded-2xl`) | `12px` | `8px` (`rounded-lg`) | Search command item rows |
| `KinematicRiskBreakdown` | `src/components/rescue/KinematicRiskBreakdown.jsx` | `16px` (`rounded-2xl`) | `12px` | `6px` (`rounded-md`) | Risk factor sub-cards |

---

## 8. Verification & Maintenance

Whenever updating or introducing new components to TrailGuard:
1. Ensure all inner radii obey $R_{\text{inner}} = \max(0, R_{\text{outer}} - P_{\text{padding}} - B_{\text{border}})$.
2. Run test suites and verify zero build regressions:
   ```bash
   cd frontend && ./node_modules/.bin/vitest run && ./node_modules/.bin/vite build
   ```
3. Update this document whenever a new design token or global component chassis is introduced.

---

## 9. External Motion & Design References

Curated inspiration sources (none publish an official MCP server; inspect via browser/web search when adapting effects):

- **https://osmo.supply** — Motion components, GSAP/CSS interaction recipes, creative layouts.
- **https://details.so** — UI & micro-interaction craft details.
- **https://annnimate.com** — Animation patterns & stateful feedback concepts.
- **https://smooothy.federic.ooo** — Smooth inertial slider / carousel mechanics.
- **https://maxibestof.one** — Curated web design & layout gallery.

See [.agents/rules/motion-references.md](.agents/rules/motion-references.md) for TrailGuard's mandatory adaptation rules (native CSS / View Transitions / WAAPI first, `prefers-reduced-motion`, strict OKLCH, and anti-slop guardrails).
