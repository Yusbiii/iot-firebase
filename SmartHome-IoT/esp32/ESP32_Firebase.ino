/**
 * 📊 ESP32_Firebase.ino - Kode Firmware Kontroller Smart Home IoT
 * --------------------------------------------------------------------------
 * Dirancang untuk: Mikrokontroler ESP32 + Sensor DHT + Modul 4 Relay
 * Library Diperlukan (Bisa diinstall via Arduino IDE Library Manager):
 * 1. Firebase ESP32 Client (oleh Mobizt) - Versi Terbaru (v3.x / v4.x)
 * 2. DHT Sensor Library (oleh Adafruit)
 * 3. Adafruit Unified Sensor (oleh Adafruit)
 * --------------------------------------------------------------------------
 * Sistem sinkron secara dua arah (Two-way Realtime Synchronization):
 * - Membaca & Mengirimkan data sensor (Suhu & Kelembaban) ke Firebase secara periodik.
 * - Mendengarkan (Streaming) perubahan state relay di database secara instan (0ms delay).
 * --------------------------------------------------------------------------
 */

#include <WiFi.h>
#include <Firebase_ESP_Client.h>
#include <DHT.h>

// Helper untuk token & objek database
#include <addons/TokenHelper.h>
#include <addons/RTDBHelper.h>

// ==========================================================================
// 1. KREDENSIAL JARINGAN & FIREBASE
// ==========================================================================
#define WIFI_SSID "NAMA_WIFI_ANDA"             // Silakan ganti dengan SSID WiFi Rumah/Kos Anda
#define WIFI_PASSWORD "PASSWORD_WIFI_ANDA"     // Silakan ganti dengan password WiFi Anda

#define API_KEY "AIzaSyAbnCY3g22YXwAxyhIKaXhFUX8KontvZ0c"
#define DATABASE_URL "https://fir-iot-yusbii-default-rtdb.asia-southeast1.firebasedatabase.app"

// ==========================================================================
// 2. PIN CONFIGURATION (KONFIGURASI PIN OUT)
// ==========================================================================
// Konfigurasi pin DHT22 atau DHT11
#define DHTPIN 15           // Sensor DHT terhubung ke GPIO 15 (D15)
#define DHTTYPE DHT22       // Ganti DHT11 jika Anda menggunakan DHT11

// Pin Relay (Aktif LOW umumnya untuk modul relay Arduino/ESP32, silakan cocokkan)
#define RELAY_1_PIN 26      // GPIO 26 (D26) -> Lampu Teras
#define RELAY_2_PIN 25      // GPIO 25 (D25) -> Lampu Ruang Tamu
#define RELAY_3_PIN 33      // GPIO 33 (D33) -> Lampu Kamar Tidur
#define RELAY_4_PIN 32      // GPIO 32 (D32) -> Lampu Dapur

// ==========================================================================
// 3. INISIALISASI VARIABEL & OBJEK GLOBAL
// ==========================================================================
DHT dht(DHTPIN, DHTTYPE);

FirebaseData fbdo_stream;   // Objek khusus untuk streaming data relay (instan)
FirebaseData fbdo_write;    // Objek khusus untuk menulis data sensor (non-blocking)
FirebaseAuth auth;
FirebaseConfig config;

unsigned long lastSensorPublishTime = 0;
const unsigned long sensorPublishInterval = 5000; // Kirim data sensor setiap 5 detik

// Stream path callback function
void streamCallback(FirebaseStream data);
void streamTimeoutCallback(bool timeout);

// ==========================================================================
// 4. SETUP UTAMA
// ==========================================================================
void setup() {
  Serial.begin(115200);
  Serial.println("\n=== SMART HOME IOT CENTER ===");

  // Inisialisasi Pin Output Relay
  pinMode(RELAY_1_PIN, OUTPUT);
  pinMode(RELAY_2_PIN, OUTPUT);
  pinMode(RELAY_3_PIN, OUTPUT);
  pinMode(RELAY_4_PIN, OUTPUT);

  // Set nilai default awal Relay OFF (Biasanya HIGH pada modul Active LOW)
  digitalWrite(RELAY_1_PIN, HIGH);
  digitalWrite(RELAY_2_PIN, HIGH);
  digitalWrite(RELAY_3_PIN, HIGH);
  digitalWrite(RELAY_4_PIN, HIGH);

  // Inisialisasi Sensor DHT
  dht.begin();
  Serial.println("[INFO] Sensor DHT telah diinisialisasi.");

  // Memulai koneksi WiFi
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  Serial.print("[WIFI] Sedang menyambungkan ke ");
  Serial.print(WIFI_SSID);

  while (WiFi.status() != WL_CONNECTED) {
    Serial.print(".");
    delay(500);
  }
  Serial.println("\n[WIFI] Berhasil Terkoneksi!");
  Serial.print("[WIFI] Alamat IP ESP32: ");
  Serial.println(WiFi.localIP());

  // Inisialisasi Konfigurasi Firebase client
  config.api_key = API_KEY;
  config.database_url = DATABASE_URL;

  // Sign up anonim/langsung untuk otentikasi database
  config.signer.signup = true;
  
  // Hubungkan ke Firebase
  Firebase.begin(&config, &auth);
  Firebase.reconnectWiFi(true);

  // Mulai dengarkan (Stream) data relay langsung dari Firebase
  // Ini mendeteksi aktivitas tombol ON/OFF website secara instan
  if (!Firebase.RTDB.beginStream(&fbdo_stream, "/relay")) {
    Serial.printf("[FIREBASE] Gagal memulai stream listener: %s\n", fbdo_stream.errorReason().c_str());
  } else {
    Serial.println("[FIREBASE] Firebase Stream Listener berhasil aktif!");
    Firebase.RTDB.setStreamCallback(&fbdo_stream, streamCallback, streamTimeoutCallback);
  }
}

// ==========================================================================
// 5. LOOP UTAMA
// ==========================================================================
void loop() {
  // Pastikan Firebase tersiap
  if (Firebase.ready()) {
    unsigned long currentMillis = millis();

    // Kirim data sensor berkala sembari mempertahankan kestabilan CPU
    if (currentMillis - lastSensorPublishTime >= sensorPublishInterval || lastSensorPublishTime == 0) {
      lastSensorPublishTime = currentMillis;
      publishSensorData();
    }
  }
}

// ==========================================================================
// 6. PUBLISH DATA SENSOR KE DATABASE
// ==========================================================================
void publishSensorData() {
  float temp = dht.readTemperature();
  float hum = dht.readHumidity();

  // Handle pembacaan sensor gagal
  if (isnan(temp) || isnan(hum)) {
    Serial.println("[DHT] Gagal membaca data dari sensor DHT22/11! Cek pemasangan kabel.");
    return;
  }

  Serial.printf("[SENSOR_DATA] Mempublish... Suhu: %.1f°C | Kelembaban: %.0f%%\n", temp, hum);

  // Buat JSON payload dari sensor untuk dikirim sekaligus
  FirebaseJson json;
  json.set("temperature", temp);
  json.set("humidity", hum);

  // Update secara non-blocking di Firebase Realtime Database
  if (Firebase.RTDB.updateNode(&fbdo_write, "/sensor", &json)) {
    Serial.println("[FIREBASE] Sukses memperbarui metrik sensor.");
  } else {
    Serial.printf("[FIREBASE] ERROR updateNode: %s\n", fbdo_write.errorReason().c_str());
  }
}

// ==========================================================================
// 7. REALTIME FIREBASE STREAM STREAMER (LISTEN SECARA CHRONOLOGICAL)
// ==========================================================================
void streamCallback(FirebaseStream data) {
  Serial.printf("[STREAM_EVENT] Terdeteksi perubahan database di path: %s\n", data.streamPath().c_str());
  Serial.printf("[STREAM_EVENT] Tipe Data: %s, Nilai: %s\n", data.dataType().c_str(), data.value().c_str());

  // Parse path yang memicu callback database
  String path = data.dataPath();
  
  // 1. Jika trigger terjadi pada seluruh sub-node di /relay
  if (path == "/") {
    FirebaseJson &json = data.jsonObject();
    FirebaseJsonData jsonData;
    
    // Relay 1
    json.get(jsonData, "relay1");
    if (jsonData.success) handleRelaySwitch(1, jsonData.intValue);
    
    // Relay 2
    json.get(jsonData, "relay2");
    if (jsonData.success) handleRelaySwitch(2, jsonData.intValue);

    // Relay 3
    json.get(jsonData, "relay3");
    if (jsonData.success) handleRelaySwitch(3, jsonData.intValue);

    // Relay 4
    json.get(jsonData, "relay4");
    if (jsonData.success) handleRelaySwitch(4, jsonData.intValue);
  } 
  // 2. Jika trigger terjadi secara spesifik pada satu buah relay (misal: /relay1)
  else if (path == "/relay1") {
    handleRelaySwitch(1, data.intData());
  } 
  else if (path == "/relay2") {
    handleRelaySwitch(2, data.intData());
  } 
  else if (path == "/relay3") {
    handleRelaySwitch(3, data.intData());
  } 
  else if (path == "/relay4") {
    handleRelaySwitch(4, data.intData());
  }
}

void streamTimeoutCallback(bool timeout) {
  if (timeout) {
    Serial.println("[STREAM] Firebase stream terganggu (timeout). Reconnecting...");
  }
}

// ==========================================================================
// 8. LOGIC SAKLAR LAMPU FISIK (ACTIVE LOW CONTROLLER)
// ==========================================================================
void handleRelaySwitch(int relayNum, int state) {
  int pin = -1;
  String lampName = "";

  switch (relayNum) {
    case 1: pin = RELAY_1_PIN; lampName = "Lampu Teras"; break;
    case 2: pin = RELAY_2_PIN; lampName = "Lampu Ruang Tamu"; break;
    case 3: pin = RELAY_3_PIN; lampName = "Lampu Kamar Tidur"; break;
    case 4: pin = RELAY_4_PIN; lampName = "Lampu Dapur"; break;
  }

  if (pin != -1) {
    if (state == 1) {
      // Nyalakan Lampu (Active LOW: diberi tegangan LOW justru mengalirkan listrik)
      digitalWrite(pin, LOW);
      Serial.printf("[KONTROL] %s MENYALA (state: 1)\n", lampName.c_str());
    } else {
      // Matikan Lampu (Active LOW: diberi tegangan HIGH menutup aliran listrik)
      digitalWrite(pin, HIGH);
      Serial.printf("[KONTROL] %s MATI (state: 0)\n", lampName.c_str());
    }
  }
}
