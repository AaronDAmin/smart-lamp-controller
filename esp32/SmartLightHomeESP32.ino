#include <WiFi.h>
#include <WebServer.h>

// Update with your WiFi credentials.
const char* WIFI_SSID = "YOUR_WIFI_NAME";
const char* WIFI_PASSWORD = "YOUR_WIFI_PASSWORD";

WebServer server(80);

// GPIO pins connected to relay IN pins (or MOSFET driver inputs).
const int LAMP1_PIN = 23;
const int LAMP2_PIN = 22;
const int LAMP3_PIN = 21;
const int LAMP4_PIN = 19;

void setLampState(int pin, bool turnOn) {
  digitalWrite(pin, turnOn ? HIGH : LOW);
}

void registerLampEndpoints(const String& lampName, int lampPin) {
  String onPath = "/" + lampName + "/on";
  String offPath = "/" + lampName + "/off";

  server.on(onPath.c_str(), HTTP_GET, [lampPin, lampName]() {
    setLampState(lampPin, true);
    server.send(200, "application/json",
                "{\"lamp\":\"" + lampName + "\",\"state\":\"on\"}");
  });

  server.on(offPath.c_str(), HTTP_GET, [lampPin, lampName]() {
    setLampState(lampPin, false);
    server.send(200, "application/json",
                "{\"lamp\":\"" + lampName + "\",\"state\":\"off\"}");
  });
}

void setup() {
  Serial.begin(115200);

  pinMode(LAMP1_PIN, OUTPUT);
  pinMode(LAMP2_PIN, OUTPUT);
  pinMode(LAMP3_PIN, OUTPUT);
  pinMode(LAMP4_PIN, OUTPUT);

  // Default all lamps OFF on boot.
  setLampState(LAMP1_PIN, false);
  setLampState(LAMP2_PIN, false);
  setLampState(LAMP3_PIN, false);
  setLampState(LAMP4_PIN, false);

  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  Serial.print("Connecting to WiFi");
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }

  Serial.println();
  Serial.print("Connected! ESP32 IP: ");
  Serial.println(WiFi.localIP());

  registerLampEndpoints("lamp1", LAMP1_PIN);
  registerLampEndpoints("lamp2", LAMP2_PIN);
  registerLampEndpoints("lamp3", LAMP3_PIN);
  registerLampEndpoints("lamp4", LAMP4_PIN);

  server.on("/", HTTP_GET, []() {
    server.send(200, "text/plain", "SmartLight Home ESP32 is running.");
  });

  server.onNotFound([]() {
    server.send(404, "application/json", "{\"error\":\"endpoint_not_found\"}");
  });

  server.begin();
  Serial.println("HTTP server started on port 80.");
}

void loop() {
  server.handleClient();
}
