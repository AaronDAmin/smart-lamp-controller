# ESP32 Firmware — SmartLight Home

This Arduino sketch turns an ESP32 into a WiFi-controlled lamp controller with optional automatic mode based on time and ambient light (LDR).

## Requirements

- ESP32 board (tested on ESP32 DevKit v1)
- [Arduino IDE](https://www.arduino.cc/en/software) >= 2.x or VS Code + Arduino extension
- Board package: **ESP32 by Espressif** (install via Boards Manager)
- No extra libraries needed — uses built-in `WiFi.h`, `WebServer.h`, `time.h`

## Wiring

| Component | ESP32 GPIO |
|-----------|-----------|
| Relay / MOSFET — Lamp 1 | 23 |
| Relay / MOSFET — Lamp 2 | 22 |
| Relay / MOSFET — Lamp 3 | 21 |
| Relay / MOSFET — Lamp 4 | 19 |
| LDR (photoresistor) | 34 (ADC input) |

> Use a relay module or MOSFET driver between the ESP32 GPIO and your lamp circuit. Never connect mains voltage directly to the ESP32.

## Configuration

Edit the top of `SmartLightHomeESP32.ino` before flashing:

```cpp
const char* WIFI_SSID     = "YOUR_WIFI_NAME";
const char* WIFI_PASSWORD = "YOUR_WIFI_PASSWORD";
```

Optional defaults (also configurable at runtime via the app):

```cpp
bool autoModeEnabled    = true;
int  autoStartHour      = 18;    // 18:00
int  autoEndHour        = 6;     // 06:00
int  darknessThreshold  = 1800;  // ADC value (0–4095); lower = darker
```

## Flashing

1. Open `SmartLightHomeESP32.ino` in Arduino IDE
2. Select your board: **ESP32 Dev Module** (or your specific variant)
3. Select the correct COM port
4. Click **Upload**
5. Open Serial Monitor at **115200 baud** — the assigned IP address will be printed

## HTTP API

Once connected, the ESP32 exposes a simple HTTP server on port 80.

| Endpoint | Description |
|----------|-------------|
| `GET /` | Health check |
| `GET /lamp1/on` | Turn lamp 1 on (disables auto mode) |
| `GET /lamp1/off` | Turn lamp 1 off (disables auto mode) |
| `GET /lamp2/on` … `GET /lamp4/off` | Same for lamps 2–4 |
| `GET /auto/on` | Enable automatic mode |
| `GET /auto/off` | Disable automatic mode |
| `GET /auto/status` | JSON status: auto state, LDR reading, current hour |
| `GET /auto/config?start=18&end=6&threshold=1800` | Update auto mode config |

### Example responses

```json
// GET /auto/status
{
  "auto": true,
  "start": 18,
  "end": 6,
  "threshold": 1800,
  "light": 1423,
  "dark": true,
  "hour": 20,
  "timeReady": true
}
```

## Auto Mode Logic

Every 5 seconds the ESP32 evaluates:

```
shouldTurnOn = isHourInWindow(now, startHour, endHour) AND ldrReading < threshold
```

- Supports overnight ranges (e.g. 18:00 → 06:00)
- Requires NTP sync (`pool.ntp.org`) for the time check
- Sending a manual lamp command disables auto mode to prevent instant override
