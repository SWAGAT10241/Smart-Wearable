# 📱 TrailGuard Mobile Companion

> Cross-platform React Native / Expo 58 companion application for hikers and field workers. Provides local-first telemetry buffering, on-device edge risk detection, authenticated BLE device pairing, and emergency incident reporting.

---

## ⚡ Core Architecture

- **Local-First Privacy:** Continuous vitals and location samples are stored in an encrypted local rolling 7-day SQLite buffer. Normal health telemetry is never uploaded to the cloud.
- **On-Device Edge Risk Engine:** Analyzes acceleration spikes, heart rate variance, and immobility to detect falls locally without network latency.
- **Authenticated Hardware Link:** Pairs with the ESP32-S3 wearable over BLE using LE Secure Connections (ECDH P-256).
- **Emergency Incident Dispatch:** Transmits emergency packages to the cloud backend only upon confirmed SOS or uncancelled fall countdowns.

---

## 📂 Subsystem Structure

```text
mobile/
├── App.js                     # Root entry component
├── app.json                   # Expo 58 project configuration
├── src/
│   ├── components/            # Reusable mobile UI cards, modals, and tab bars
│   ├── context/               # AuthContext, DeviceContext, LiveDataContext
│   ├── hooks/                 # Screen domain hooks (useDashboardData, useHistoryData)
│   ├── lib/                   # Hardened apiClient, secure storage, and profile helpers
│   ├── navigation/            # AppNavigator & bottom tab navigation
│   ├── screens/               # Declarative UI screens (Dashboard, LiveMap, Alerts, etc.)
│   ├── theme/                 # Design tokens, palette, and typography
│   └── utils/                 # Standardized ApiError and data formatters
├── tests/                     # BLE packet and reconnection policy tests
├── plugins/                   # Expo native configuration plugins
├── scripts/                   # check-syntax.js and CI validation helpers
└── package.json
```

---

## 🔐 Environment Configuration

Create a local `mobile/.env` file from `.env.example`:

```env
EXPO_PUBLIC_API_URL=http://YOUR-HOST-IP:3000/api
EXPO_PUBLIC_WS_URL=ws://YOUR-HOST-IP:3000/live
```

> **Note:** For physical devices, replace `YOUR-HOST-IP` with your development computer's LAN IP or hostname (e.g. `192.168.1.15`).

---

## 🚀 Getting Started

### 1. Install Dependencies
```bash
cd mobile
corepack enable
pnpm install --frozen-lockfile
```

### 2. Build the Native Development App

BLE and the Android foreground service require native code, so Expo Go is not
supported. Generate the native projects and install a development build:

```bash
pnpm exec expo prebuild
pnpm exec expo run:android
```

On macOS, use `pnpm exec expo run:ios` to build and install for iOS. Start the
Metro server for the development build with:

```bash
pnpm exec expo start --dev-client
```

Android keeps the BLE connection alive with a foreground service and persistent
notification while the connection is enabled. iOS uses CoreBluetooth central
background mode and state restoration. Both platforms still apply their own
background execution limits; force-stopping the app disables restoration.

The firmware's maximum telemetry payload is 512 bytes. Android requests ATT MTU
515 (the payload plus the three-byte ATT header); iOS negotiates MTU through
CoreBluetooth automatically.

---

## 🧪 Verification & CI Checks

```bash
# 1. Validate JS syntax and imports across all mobile files
node scripts/check-syntax.js

# 2. Run focused BLE packet and reconnect policy tests
pnpm test

# 3. Validate Expo dependencies and project configuration
npx expo-doctor

# 4. Validate production bundle export
npx expo export -p android --no-bytecode
```

> 📖 **Specifications:** Consult the [Official System Architecture Wiki](https://github.com/SWAGAT10241/Smart-Wearable/wiki/02---System-Architecture) and [Privacy & Governance Wiki](https://github.com/SWAGAT10241/Smart-Wearable/wiki/16---Privacy-&-Data-Governance).
