#include <WiFi.h>
#include <WebServer.h>
#include <time.h>

// Update with your WiFi credentials.
const char* WIFI_SSID = "YOUR_WIFI_NAME";
const char* WIFI_PASSWORD = "YOUR_WIFI_PASSWORD";

WebServer server(80);

// GPIO pins connected to relay IN pins (or MOSFET driver inputs).
const int LAMP1_PIN = 23;
const int LAMP2_PIN = 22;
const int LAMP3_PIN = 21;
const int LAMP4_PIN = 19;

// LDR (photoresistor) analog pin (ADC). Adjust to your wiring.
const int LDR_PIN = 34;

// Automatic mode config.
bool autoModeEnabled = true;
int autoStartHour = 18;      // 18:00
int autoEndHour = 6;         // 06:00
int darknessThreshold = 1800; // Lower than this = dark (adjust after calibration)

// Optional periodic automation check.
unsigned long lastAutoCheckMs = 0;
const unsigned long AUTO_CHECK_INTERVAL_MS = 5000;

const int LAMP_COUNT = 4;
const int lampPins[LAMP_COUNT] = {LAMP1_PIN, LAMP2_PIN, LAMP3_PIN, LAMP4_PIN};
const char* lampNames[LAMP_COUNT] = {"lamp1", "lamp2", "lamp3", "lamp4"};
bool lampStates[LAMP_COUNT] = {false, false, false, false};

void setLampState(int lampIndex, bool turnOn) {
  if (lampIndex < 0 || lampIndex >= LAMP_COUNT) return;
  digitalWrite(lampPins[lampIndex], turnOn ? HIGH : LOW);
  lampStates[lampIndex] = turnOn;
}

int readLightLevel() {
  return analogRead(LDR_PIN);
}

bool isDark() {
  // For typical LDR divider wiring on ESP32 ADC:
  // lower ADC value often means darker environment.
  int light = readLightLevel();
  return light < darknessThreshold;
}

bool isHourInWindow(int hourNow, int startHour, int endHour) {
  // Same start/end means always active.
  if (startHour == endHour) return true;

  // Example: 08 -> 18
  if (startHour < endHour) {
    return hourNow >= startHour && hourNow < endHour;
  }

  // Overnight range. Example: 18 -> 06
  return hourNow >= startHour || hourNow < endHour;
}

bool getCurrentHour(int& hourOut) {
  struct tm timeInfo;
  if (!getLocalTime(&timeInfo, 150)) {
    return false;
  }
  hourOut = timeInfo.tm_hour;
  return true;
}

void applyAutomationNow() {
  if (!autoModeEnabled) return;

  int hourNow = 0;
  if (!getCurrentHour(hourNow)) {
    Serial.println("Automation skipped: NTP time not ready.");
    return;
  }

  bool inTimeRange = isHourInWindow(hourNow, autoStartHour, autoEndHour);
  bool darkNow = isDark();
  bool shouldTurnOn = inTimeRange && darkNow;

  for (int i = 0; i < LAMP_COUNT; i++) {
    setLampState(i, shouldTurnOn);
  }
}

void registerLampEndpoints(const String& lampName, int lampIndex) {
  String onPath = "/" + lampName + "/on";
  String offPath = "/" + lampName + "/off";

  server.on(onPath.c_str(), HTTP_GET, [lampIndex, lampName]() {
    // Manual command disables auto mode to avoid instant override.
    autoModeEnabled = false;
    setLampState(lampIndex, true);
    server.send(200, "application/json",
                "{\"lamp\":\"" + lampName + "\",\"state\":\"on\",\"auto\":false}");
  });

  server.on(offPath.c_str(), HTTP_GET, [lampIndex, lampName]() {
    // Manual command disables auto mode to avoid instant override.
    autoModeEnabled = false;
    setLampState(lampIndex, false);
    server.send(200, "application/json",
                "{\"lamp\":\"" + lampName + "\",\"state\":\"off\",\"auto\":false}");
  });
}

void setup() {
  Serial.begin(115200);

  for (int i = 0; i < LAMP_COUNT; i++) {
    pinMode(lampPins[i], OUTPUT);
  }
  pinMode(LDR_PIN, INPUT);

  // Default all lamps OFF on boot.
  for (int i = 0; i < LAMP_COUNT; i++) {
    setLampState(i, false);
  }

  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  Serial.print("Connecting to WiFi");
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }

  Serial.println();
  Serial.print("Connected! ESP32 IP: ");
  Serial.println(WiFi.localIP());

  // Configure SNTP (UTC by default). Change "UTC0" if you need local TZ.
  configTzTime("UTC0", "pool.ntp.org", "time.nist.gov");

  registerLampEndpoints("lamp1", 0);
  registerLampEndpoints("lamp2", 1);
  registerLampEndpoints("lamp3", 2);
  registerLampEndpoints("lamp4", 3);

  // Enable auto mode.
  server.on("/auto/on", HTTP_GET, []() {
    autoModeEnabled = true;
    applyAutomationNow();
    server.send(200, "application/json", "{\"auto\":true}");
  });

  // Disable auto mode.
  server.on("/auto/off", HTTP_GET, []() {
    autoModeEnabled = false;
    server.send(200, "application/json", "{\"auto\":false}");
  });

  // Configure automation:
  // /auto/config?start=18&end=6&threshold=1800
  server.on("/auto/config", HTTP_GET, []() {
    if (server.hasArg("start")) {
      int v = server.arg("start").toInt();
      if (v >= 0 && v <= 23) autoStartHour = v;
    }
    if (server.hasArg("end")) {
      int v = server.arg("end").toInt();
      if (v >= 0 && v <= 23) autoEndHour = v;
    }
    if (server.hasArg("threshold")) {
      int v = server.arg("threshold").toInt();
      if (v >= 0 && v <= 4095) darknessThreshold = v;
    }

    String json = "{";
    json += "\"auto\":" + String(autoModeEnabled ? "true" : "false") + ",";
    json += "\"start\":" + String(autoStartHour) + ",";
    json += "\"end\":" + String(autoEndHour) + ",";
    json += "\"threshold\":" + String(darknessThreshold);
    json += "}";
    server.send(200, "application/json", json);
  });

  server.on("/auto/status", HTTP_GET, []() {
    int hourNow = -1;
    bool hasTime = getCurrentHour(hourNow);
    int light = readLightLevel();

    String json = "{";
    json += "\"auto\":" + String(autoModeEnabled ? "true" : "false") + ",";
    json += "\"start\":" + String(autoStartHour) + ",";
    json += "\"end\":" + String(autoEndHour) + ",";
    json += "\"threshold\":" + String(darknessThreshold) + ",";
    json += "\"light\":" + String(light) + ",";
    json += "\"dark\":" + String(isDark() ? "true" : "false") + ",";
    json += "\"hour\":" + String(hourNow) + ",";
    json += "\"timeReady\":" + String(hasTime ? "true" : "false");
    json += "}";
    server.send(200, "application/json", json);
  });

  server.on("/", HTTP_GET, []() {
    server.send(200, "text/plain", "SmartLight Home ESP32 is running.");
  });

  server.onNotFound([]() {
    server.send(404, "application/json", "{\"error\":\"endpoint_not_found\"}");
  });

  server.begin();
  Serial.println("HTTP server started on port 80.");
  applyAutomationNow();
}

void loop() {
  server.handleClient();

  if (millis() - lastAutoCheckMs >= AUTO_CHECK_INTERVAL_MS) {
    lastAutoCheckMs = millis();
    applyAutomationNow();
  }
}
