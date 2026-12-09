# Color Space & Token Standards (OKLCH & Hex Exclusivity)

All AI agents (Google Antigravity, GitHub Copilot, Cursor, Claude Code, etc.) and human developers modifying styles, tokens, or components across TrailGuard must strictly adhere to these color format standards.

---

### 1. Primary Standard: OKLCH for All Theme & Component Tokens
- **Rule:** All dynamic color tokens, semantic palettes, status colors, borders, interactive states, and component accents must be authored in **OKLCH** (`oklch(L C H)` or `oklch(L C H / alpha)`).
- **Rationale:** OKLCH (CSS Color Module Level 4) guarantees **Perceptual Uniformity**. Lightness (`L`) is mathematically consistent across all hues. A lightness of `0.70` has identical perceived visual brightness whether the hue is red, teal, amber, or violet. This prevents contrast degradation between Dark and Light modes and is natively aligned with Tailwind CSS v4.
- **Syntax:**
  - Base colors: `oklch(0.65 0.19 155)` (Teal 500)
  - Alpha transparency: `oklch(0.65 0.19 155 / 0.85)` (Native slash syntax)

---

### 2. Base Surface Standard: 6-Digit Hex for Static Fixed Canvases
- **Rule:** Solid, static root canvas and elevated surface backgrounds may use standardized **6-digit Hex codes** (`#FFFFFF`, `#0F172A`, `#0B1320`, `#161B22`).
- **Enforcement:** Hex is restricted strictly to root background foundations and high-level structural chassis where gamut mapping and perceptual lightness arithmetic are unnecessary.

---

### 3. Absolute Omission: HSL & HSLA Strict Ban
- **Rule:** Never author or introduce colors using `hsl()` or `hsla()`.
- **Enforcement:** HSL is a non-uniform 1970s color model that distorts perceived luminance (e.g., 50% lightness yellow has an extreme perceived brightness of ~90%, whereas 50% lightness blue has a perceived brightness of ~10%). Introducing HSL causes severe WCAG accessibility violations and visual inconsistency between themes.

---

### 4. Legacy RGB/RGBA Deprecation
- **Rule:** Do not introduce new `rgb()` or `rgba()` strings for color declarations.
- **Enforcement:**
  - For solid colors, use `oklch()` or `#HEX`.
  - For translucent colors or overlays, use `oklch(L C H / alpha)`.
  - The only exception is legacy browser-engine CSS filter fallbacks or WebGL canvas contexts that strictly require `rgba()`.

---

### 5. Single Source of Truth
- **Primitives & Semantics:** All tokens must be declared in `frontend/src/index.css` under Layer 1 (Primitives) and Layer 2 (Semantics).
- **Never inline hardcoded ad-hoc color strings** into components when an existing CSS custom property (`var(--color-primary-500)`, `var(--surface-card)`) or semantic OKLCH token exists.

---

### 6. Visual Hierarchy & 60-30-10 Color Proportion Budget
- **Rule:** All application surfaces, dashboards, modals, and coachmarks must maintain a strict **60-30-10 perceptual visual balance** across Light and Dark modes:
  - **60% Neutral Canvas & Legible Copy (`--surface-canvas`, `--surface-card`, `--text-primary`):** Uncluttered matte workspace background and primary text so telemetry and routes breathe without color fatigue.
  - **30% Structural Surfaces & Framing (`--surface-elevated`, `--border-default`, `--text-secondary`):** Card headers, muted metadata, dividers, input wells, and subtle inactive segments.
  - **10% High-Signal Accents & Alerts (`--action-primary`, `--status-optimal`, `--status-warning`, `--action-destructive`):** Reserved strictly for primary CTAs, active route/tab indicators, active focus rings, and genuine safety/incident alerts.
- **Prohibition:** Never wrap entire sections, secondary labels, decorative hints, or coachmark cards in saturated cyan/teal fills, glow shadows, or competing borders. If an element is informational rather than primary or critical, style it inside the 60% / 30% matte neutral tier.
