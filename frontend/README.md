# 🖥️ TrailGuard Rescue Web Dashboard

> React 19 / Vite 8 monitoring and rescue dashboard providing real-time MapLibre GL mapping, Lenis inertial smooth scrolling, Raycast-style command palette (`⌘K`), Google One Tap authentication, safety readiness check-in streaks, and session-scoped WebSocket emergency coordination for TrailGuard.

---

## ⚡ Key Capabilities

- **🏃 Lenis Inertial Smooth Scrolling:** Studio Freight / Darkroom Engineering Lenis smooth scroll engine delivering butter-smooth, fluid scrolling with automatic `prefers-reduced-motion` detection and route transition resets.
- **⚡ Raycast / Linear Tactical Command Palette (`⌘K`):** Global keyboard-accessible incident search, telemetry navigation, and quick-action launcher with adaptive Light/Dark mode styling and inner scroll isolation (`data-lenis-prevent`).
- **🎨 Strict OKLCH & Hex Color Model:** Mathematically uniform color scales across Light and Dark themes (`oklch(L C H)`), 3D tactile dew drop water bubbles, and zero legacy `rgba()` / `hsl()` formats.
- **🗺️ Interactive Geospatial Tracking:** Real-time MapLibre GL coordinate plotting with live GNSS 3D fix indicators, crosshairs, and trail replay.
- **📊 Modular Telemetry & Tactical Sparklines:**
  - `ActivitySummary.jsx`: 4-column metric grid with gradient area-fill SVG sparklines and live trend pulse dots.
  - `StatCard.jsx`: Tactile 3D dew drop cards with `tabular-nums` monospace numbers and live cardiac heartbeat oscillation.
  - `LineTrace.jsx`: Continuous heart rate ($SpO_2$) and barometric pressure curves.
  - `BarTrace.jsx`: Humidity distribution and environmental ranges.
  - `GaugeBar.jsx`: Blood oxygen ($SpO_2$) linear gauge with safety thresholds.
  - `TemperatureGauge.jsx`: Thermal spectrum gradient gauge.
- **🛡️ Active Incident Monitoring:** Live radar pulse ring indicating continuous 50Hz 3-axis IMU sampling with high-contrast OKLCH severity flags.
- **📱 Web Bluetooth (BLE) Diagnostics:** Direct browser-to-wearable diagnostic pairing via Web Bluetooth API.
- **🎫 Secure Real-Time Feed, PWA Updates & Accessible UX:** Consumes single-use tickets from `POST /api/emergency/ws-ticket` over `/live`, supports Google Identity Services One Tap login, provides a global accessible `ToastContext` (with Undo actions), `useDebounce` filtering in `SearchModal`, `aria-invalid` / `role="alert"` inline form errors on `Field` & `PhoneField`, WCAG AA contrast tokens across Light/Dark themes, and a build-versioned `PwaUpdateBanner` (auto-stamped `dist/sw.js` + `controllerchange` reload + `must-revalidate` cache headers on Nginx/Vercel).

---

## 📂 Subsystem Structure

```text
frontend/
├── src/
│   ├── assets/              # WebP optimized graphics, images, and global styles
│   ├── components/
│   │   ├── app/             # Application shell, navigation, & layout
│   │   ├── auth/            # AuthCard, PhoneField, login/register forms
│   │   ├── charts/          # Modular SVG trace charts (LineTrace, GaugeBar, etc.)
│   │   ├── common/          # OnboardingTour, SearchModal, PwaUpdateBanner, MiniStats, ErrorBoundary
│   │   ├── dashboard/       # DashboardHeader, TrailReadinessStrip, QuickStatsGrid, LiveLocationCard, RecentEventsCard
│   │   ├── devices/         # Device inventory & pairing panels
│   │   └── ui/              # Motion3DCard and tactile container widgets
│   ├── context/             # React Contexts (AuthContext, DeviceContext, LiveDataContext, ThemeContext, ToastContext)
│   ├── hooks/               # Custom hooks (useDashboardData, useTelemetryHistory, useUpdatedTime, useDebounce)
│   ├── lib/                 # REST apiClient, onboardingTour, safetyReadiness, Web BLE clients
│   ├── pages/               # Route views (Landing, Dashboard, History, Settings, About)
│   └── utils/               # Formatting, normalization, and metrics calculation
├── test/                    # Vitest & React Testing Library test suites (30 suites)
├── e2e/                     # Playwright accessibility (@axe-core/playwright) & E2E specs
├── vite.config.js           # Vite 8 configuration with Rollup/Rolldown optimizations
└── package.json
```

---

## 🔐 Environment Configuration

Create a local `frontend/.env` file from `.env.example`:

```env
VITE_API_URL=http://localhost:3000/api
VITE_WS_URL=ws://localhost:3000/live
VITE_APP_NAME=TrailGuard
VITE_GOOGLE_CLIENT_ID=
```

| Variable | Description | Example |
| :--- | :--- | :--- |
| `VITE_API_URL` | Backend REST API base URL | `http://localhost:3000/api` |
| `VITE_WS_URL` | Backend session-scoped WebSocket endpoint | `ws://localhost:3000/live` |
| `VITE_APP_NAME` | Application branding title | `TrailGuard` |
| `VITE_GOOGLE_CLIENT_ID` | Optional Google One Tap OAuth client ID | `<client-id>.apps.googleusercontent.com` |

---

## 🚀 Getting Started

### 1. Install Dependencies
```bash
cd frontend
corepack enable
pnpm install
```

### 2. Start Development Server
```bash
cd frontend
pnpm dev
```
The application will be accessible at `http://localhost:5173`.

### 3. Build for Production
```bash
cd frontend
pnpm build
```
Generates production-optimized static assets in `dist/`.

---

## 🧪 Testing & Verification

```bash
# Run lint, typecheck, and Vitest test suites
cd frontend && pnpm run lint && pnpm run typecheck && pnpm run test:run

# Verify production build compilation
cd frontend && pnpm run build

# Run Playwright E2E & WCAG AA accessibility specs
cd frontend && pnpm run test:e2e
```
