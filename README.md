# SmartLight Home

A React Native (Expo) mobile app to control home lamps via an ESP32 microcontroller over WiFi. Features a dark smart-home dashboard, interactive floor plan, energy tracking, and automatic lighting based on time and ambient light.

![Platform](https://img.shields.io/badge/platform-Android%20%7C%20iOS-blue)
![Expo](https://img.shields.io/badge/expo-~54.0.0-black)
![React Native](https://img.shields.io/badge/react--native-0.81.5-61dafb)
![License](https://img.shields.io/badge/license-MIT-green)

---

## Screenshots

![Interface de l'application SmartLight Home](public/Interface%20de%20l'application%20SmartLight%20Home.png)

![Plan interactif — SmartLight Home](public/img.png)

---

## Features

- Authentication (local SQLite — sign up / sign in / sign out)
- Home dashboard with active lamp count and daily energy consumption
- Interactive floor plan — draw rooms, drag and toggle lamp nodes
- Lamp list with per-lamp on/off switch and power usage
- Energy charts rendered with `react-native-svg`
- ESP32 HTTP control (toggle lamps, auto mode, LDR-based darkness detection)
- Offline-first: failed commands are queued and retried on reconnect
- Anonymous analytics batching (opt-in, sent to your own endpoint)

---

## Project Structure

```
SmartLightHome/
├── App.js                        # Root component, navigation & providers
├── index.js                      # Expo entry point
├── app.json                      # Expo config
├── esp32/
│   └── SmartLightHomeESP32.ino   # Arduino sketch for ESP32
├── docs/
│   └── analytics/                # Analytics API schema & examples
└── src/
    ├── components/
    │   ├── EnergyChart.js        # SVG energy bar chart
    │   ├── FloorGrid.js          # Interactive floor plan canvas
    │   ├── LampCard.js           # Lamp list item card
    │   └── LampIcon.js           # Lamp SVG icon
    ├── context/
    │   ├── AuthContext.js        # Auth state (sign in/up/out)
    │   └── LampContext.js        # Lamp & room state, ESP32 sync
    ├── navigation/
    │   ├── AuthStack.js          # Login / Signup stack
    │   └── MainTabs.js           # Bottom tab navigator
    ├── screens/
    │   ├── HomeScreen.js         # Dashboard
    │   ├── FloorPlanScreen.js    # Floor plan editor
    │   ├── LampsScreen.js        # Lamp list
    │   ├── EnergyScreen.js       # Energy usage charts
    │   ├── SettingsScreen.js     # ESP32 URL + auto mode config
    │   ├── LoginScreen.js        # Login form
    │   └── SignupScreen.js       # Sign up form
    ├── services/
    │   ├── esp32Api.js           # HTTP calls to ESP32
    │   ├── localDb.js            # SQLite database (expo-sqlite)
    │   └── analyticsService.js   # Event tracking & batch upload
    └── theme/
        └── colors.js             # App color palette
```

---

## Requirements

- [Node.js](https://nodejs.org/) >= 18
- [Expo CLI](https://docs.expo.dev/get-started/installation/) (`npm install -g expo-cli`)
- [Expo Go](https://expo.dev/client) app on your Android/iOS device, **or** an emulator
- An ESP32 board flashed with `esp32/SmartLightHomeESP32.ino` (optional — app works without it)

---

## Getting Started

```bash
# 1. Clone the repo
git clone  https://github.com/AaronDAmin/smart-lamp-controller.git
cd SmartLightHome

# 2. Install dependencies
npm install

# 3. Align Expo package versions (recommended after cloning)
npx expo install --fix

# 4. Start the dev server
npm run start
```

Then scan the QR code with Expo Go, or press `a` for Android emulator / `i` for iOS simulator.

---

## ESP32 Setup

### Hardware

| Component | Connection |
|-----------|-----------|
| Relay / MOSFET for Lamp 1 | GPIO 23 |
| Relay / MOSFET for Lamp 2 | GPIO 22 |
| Relay / MOSFET for Lamp 3 | GPIO 21 |
| Relay / MOSFET for Lamp 4 | GPIO 19 |
| LDR (photoresistor) | GPIO 34 (ADC) |

### Flash the sketch

1. Open `esp32/SmartLightHomeESP32.ino` in the [Arduino IDE](https://www.arduino.cc/en/software) (or VS Code with the Arduino extension).
2. Install the board: **ESP32 by Espressif** via Boards Manager.
3. Edit the WiFi credentials at the top of the file:
   ```cpp
   const char* WIFI_SSID     = "YOUR_WIFI_NAME";
   const char* WIFI_PASSWORD = "YOUR_WIFI_PASSWORD";
   ```
4. Select your board and port, then upload.
5. Open the Serial Monitor at 115200 baud — the ESP32 IP address will be printed on connection.

### HTTP API

Base URL: `http://<ESP32_IP>` (configure in the app's Settings tab)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/lamp1/on` | Turn lamp 1 on |
| GET | `/lamp1/off` | Turn lamp 1 off |
| GET | `/lamp2/on` … `/lamp4/off` | Same for lamps 2–4 |
| GET | `/auto/on` | Enable automatic mode |
| GET | `/auto/off` | Disable automatic mode |
| GET | `/auto/status` | Get current auto mode status + LDR reading |
| GET | `/auto/config?start=18&end=6&threshold=1800` | Configure auto mode |

> Note: sending a manual on/off command automatically disables auto mode to prevent instant override.

### Auto Mode

When enabled, the ESP32 turns all lamps on/off every 5 seconds based on two conditions:
- Current hour is within the configured time window (default 18:00 → 06:00)
- LDR reading is below the darkness threshold (default 1800 / 4095)

NTP time sync is required for the time window check (`pool.ntp.org`).

---

## Analytics (optional)

The app includes an anonymous event tracking system that batches events locally (SQLite) and uploads them to a configurable endpoint.

- Events are stored locally and uploaded in batches of up to 100
- Upload is triggered when the batch reaches 100 events, or once per day
- The batch payload schema is documented in `docs/analytics/analytics-batch-v1.schema.json`
- To disable analytics, simply remove the `trackAnalyticsEvent` calls or set `ANALYTICS_ENDPOINT` in `src/services/analyticsService.js` to your own server

---

## Building a Release APK

This project uses Expo managed workflow. The recommended way to build a release APK is via [EAS Build](https://docs.expo.dev/build/introduction/):

```bash
npm install -g eas-cli
eas login
eas build --platform android
```

For a local build (requires Android Studio and the `android/` folder generated via `npx expo prebuild`):

```bash
npx expo prebuild --platform android
cd android
./gradlew assembleRelease
```

Output: `android/app/build/outputs/apk/release/app-release.apk`

---

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

---

## License

MIT — see [LICENSE](LICENSE) for details.
