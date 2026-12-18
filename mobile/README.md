# 📱 TrailGuard Mobile Companion

> Cross-platform React Native / Expo 58 companion application for hikers and field workers. Provides encrypted local telemetry buffering, on-device fall detection, authenticated BLE device pairing, and emergency incident reporting.

---

## ⚡ Core Architecture

- **Local-First Privacy:** One-minute summaries of phone motion, vitals, environment, and location are retained for six hours in a SQLCipher-encrypted SQLite database. Its key is stored in the platform secure store.
- **On-Device Edge Risk Engine:** A phone accelerometer detects freefall below 0.5g for at least 80ms, an impact above 3g within 1.5 seconds, then a posture change of at least 60 degrees followed by three seconds of stillness. Native dev/production builds can run this natively via the local Expo Module `mobile/modules/trailguard-fall-detector/` (**Swift / CoreMotion** on iOS, **Kotlin / SensorManager** on Android), falling back automatically to `src/lib/fallDetection.js` in Expo Go and Node tests.
- **Authenticated Hardware Link:** Pairs with the ESP32-S3 wearable over BLE using LE Secure Connections (ECDH P-256).
- **Emergency Incident Dispatch:** Transmits emergency packages to the cloud backend only upon confirmed SOS or uncancelled fall countdowns.
- **Encrypted Incident Dossier:** The 30-second haptic and audible cancellation alert packages the six-hour local summaries using AES-256-GCM; its AES key is wrapped with the authenticated server RSA public key.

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

Configure `EMERGENCY_DOSSIER_RSA_PRIVATE_KEY` on the backend with a private RSA key of at least 2048 bits. Keep it in the deployment secret store; never commit the private key. The mobile app retrieves the corresponding public key from the authenticated `/api/emergency/sessions/dossier-key` endpoint. If the key is not configured, emergency dossier dispatch fails visibly and can be retried.

Generate a key pair with `openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:3072 -out emergency-dossier-private.pem` and store the private PEM contents in the backend secret manager as `EMERGENCY_DOSSIER_RSA_PRIVATE_KEY` (with line breaks encoded as `\n` when required by the secret provider). Do not add the private key to the repository.

Authorized responders retrieve the decrypted `data.edgeDossier` through the existing six-hour historical endpoint; access is recorded before decryption and remains subject to assignment expiry. Keep the configured private key unchanged until all sessions encrypted with it have expired (48 hours).

The encrypted telemetry store requires a native build with SQLCipher enabled by `expo-sqlite` in `app.json`. Expo Go does not include SQLCipher; use a development build or a production app binary.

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
For local native testing, use a development build (`pnpm exec expo run:android` or `pnpm exec expo run:ios`) or an EAS development build. Expo Go can run the rest of the app but cannot validate the encrypted telemetry store.

---

## 🧪 Verification & CI Checks

```bash
# 1. Validate JS syntax and imports across all mobile files
node scripts/check-syntax.js

# 2. Run focused on-device fall-engine tests
pnpm test

# 3. Validate Expo dependencies and project configuration
npx expo-doctor

# 4. Validate production bundle export
npx expo export -p android --no-bytecode
```

> 📖 **Specifications:** Consult the [Official System Architecture Wiki](https://github.com/SWAGAT10241/Smart-Wearable/wiki/02---System-Architecture) and [Privacy & Governance Wiki](https://github.com/SWAGAT10241/Smart-Wearable/wiki/16---Privacy-&-Data-Governance).
