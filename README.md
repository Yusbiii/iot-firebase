# 🏡 Premium Smart Home IoT Dashboard with Firebase Realtime Database

Selamat datang di projek **Smart Home IoT Dashboard - Premium Edition**. Projek ini dirancang khusus untuk memonitoring kondisi sensor dan mengontrol peralatan elektronik secara realtime menggunakan **Firebase Realtime Database (SDK v10.12.2)** dan mikrokontroler **ESP32**. 

Aplikasi ini menggunakan teknologi **HTML, CSS (Tailwind CSS v4), dan JavaScript Modern (ES6 Modules)** murni yang dilapisi visual premium bercorak **Dark Mode, Glassmorphism, dan Neon Glow** untuk memberikan kesan futuristik yang luar biasa, menjadikannya sangat siap untuk dipresentasikan didepan dosen penguji atau pameran kampus.

---

## 📂 Struktur Folder Projek

```text
SmartHome-IoT/
│
├── index.html            # File layout HTML utama dengan visual glassmorphism
├── style.css             # Desain CSS kustom, animasi hologram, dan neon glow
├── script.js             # Engine pengendali logika, asisten suara, dan real-time sinkronisasi
├── firebase-config.js    # Konfigurasi otentikasi & database URL Firebase Modular SDK v10.12.2
│
├── esp32/
│   └── ESP32_Firebase.ino # Firmware mikrokontroler C++ (Arduino IDE) untuk di-upload ke ESP32
│
├── firebase.json         # Konfigurasi siap deploy ke Firebase Hosting
└── README.md             # Panduan instruksi instalasi & presentasi projek lengkap (file ini)
```

---

## ⚡ Fitur Utama & Keunggulan

1. **Dashboard Monitoring Realtime**
   * **Suhu & Kelembaban**: Divisualisasikan melalui gauge melingkar digital dengan perpaduan warna neon.
   * **Realtime Clock**: Jam digital presisi tinggi dengan format tanggal Indonesia.
   * **Status Firebase**: Indikator pulsing dot hijau/merah yang secara dinamis menunjukkan status web socket database.
   * **Status ESP32 Heartbeat Indicator**: Algoritma cerdas yang mendeteksi apakah mikrokontroler ESP32 sedang online/offline secara otomatis berdasarkan kestabilan push sensor terakhir dalam 15 detik.

2. **Kontrol Relay (4 Channel Switch)**
   * **Sistem Sinkron Dua Arah**: Saat tombol web ditekan, data terkirim langsung ke Firebase dan relay fisik pada ESP32 berubah saat itu juga (0ms delay). Sebaliknya, jika ada klien lain yang mengubah relay, lampu indikator di web Anda akan langsung ikut berubah secara otomatis tanpa refresh halaman.
   * **Visual Lampu Realistis**: Lampu bohlam di dashboard akan bersinar berpendar (glow effect) menyesuaikan warna relasi yang menyala.

3. **Asisten Perintah Suara (Voice Command)**
   * **Web Speech API**: Mengontrol peralatan rumah dengan ucapan suara Bahasa Indonesia directly di browser.
   * **Smart Keywords**: Mendukung frasa intuitif seperti *"Nyalakan lampu 1"*, *"Matikan lampu 3"*, *"Nyalakan semua lampu"*, hingga *"Matikan semua lampu"*.
   * **Speech-to-Text Log**: Hasil perkataan Anda langsung dirender di layar lengkap dengan gelombang frekuensi (wave-sound) dinamis.

4. **Premium UI/UX Transitions**
   * **Smooth Entry Loader**: Efek transisi halus (fade-out) saat menghubungkan ke database saat pertama kali aplikasi dibuka.
   * **Toast Notification Center**: Notifikasi modern (Success, Info, Warning, Error) melayang di sudut layar demi user experience terbaik.

---

## 🛠️ Cara Menjalankan Projek di VS Code (Live Server)

Aplikasi frontend ini dibuat menggunakan modul ES6 modern, artinya wajib dijalankan melalui server lokal (tidak bisa klik ganda file `.html` secara langsung).

1. Buka aplikasi **VS Code** di komputer Anda.
2. Pasang ekstensi **Live Server** (oleh Ritwick Dey) via tab Extensions (`Ctrl+Shift+X`).
3. Tarik seluruh folder projek ini ke dalam VS Code.
4. Klik kanan file `index.html` dan pilih **Open with Live Server**.
5. Aplikasi akan berjalan otomatis pada peramban default Anda di alamat: `http://127.0.0.1:5500/index.html`.

---

## ☁️ Cara Deploy Projek ke Firebase Hosting

Bagikan projek luar biasa Anda ke seluruh dunia secara gratis hanya dengan beberapa baris perintah.

1. Buka terminal di folder projek Anda.
2. Install **Firebase CLI** secara global di komputer Anda jika belum:
   ```bash
   npm install -g firebase-tools
   ```
3. Lakukan proses login akun Google Anda:
   ```bash
   firebase login
   ```
4. Inisialisasi Firebase di direktori projek Anda:
   ```bash
   firebase init hosting
   ```
   * Pilih akun & projek Firebase: `fir-iot-yusbii`.
   * Tentukan direktori publik: `dist` (Jika menggunakan kompilator bundler) atau pilih folder saat ini `.`.
   * Konfigurasi sebagai single-page app: `Yes`.
5. Karena projek ini telah memiliki settingan bawaan di file `firebase.json`, Anda tinggal menjalankan perintah deploy:
   ```bash
   firebase deploy
   ```
6. Selesai! Konsol akan menampilkan tautan live web Anda secara online (misal: `https://fir-iot-yusbii.web.app`).

---

## 🔌 Cara Menghubungkan ESP32 ke Firebase Realtime Database

Ikuti langkah-langkah di bawah untuk mengubah modul ESP32 Anda menjadi perangkat pintar sesungguhnya.

### 1. Persiapan Software (Arduino IDE)
Pastikan Anda telah memasang modul core library ESP32 di papan Arduino IDE Anda.
Kemudian pasang pustaka-pustaka (libraries) pendukung berikut:
1. **Firebase ESP32 Client** (by Mobizt) - Melalui Library Manager.
2. **DHT Sensor Library** (by Adafruit) - Untuk memproses data sensor DHT.
3. **Adafruit Unified Sensor** (by Adafruit).

### 2. Modifikasi Kode Firmware ESP32
Buka file `/esp32/ESP32_Firebase.ino` menggunakan Arduino IDE, lalu sesuaikan bagian berikut:

```cpp
#define WIFI_SSID "NAMA_WIFI_RUMAH/KOS"       // Ubah dengan nama WiFi Anda
#define WIFI_PASSWORD "PASSWORD_WIFI"        // Ubah dengan password WiFi Anda

#define API_KEY "AIzaSyAbnCY3g22YXwAxyhIKaXhFUX8KontvZ0c"
#define DATABASE_URL "https://fir-iot-yusbii-default-rtdb.asia-southeast1.firebasedatabase.app"
```

### 3. Skema Wiring Fisik ESP32 & Modul Relay
Hubungkan komponen perangkat keras Anda dengan pinout default berikut:

| Komponen | Pin ESP32 | Keterangan |
| :--- | :--- | :--- |
| **DHT22 / DHT11 Sensor** | GPIO 15 (D15) | Jalur Data Sensor |
| **Relay 1** | GPIO 26 (D26) | Pengendali Lampu Teras |
| **Relay 2** | GPIO 25 (D25) | Pengendali Lampu Ruang Tamu |
| **Relay 3** | GPIO 33 (D33) | Pengendali Lampu Kamar |
| **Relay 4** | GPIO 32 (D32) | Pengendali Lampu Dapur |

*Catatan: Modul relay umumnya merupakan sistem **Active LOW**, artinya relay akan menyala bila pin ESP32 diberi logika `LOW` (0V).*

### 4. Upload Firmware
Hubungkan ESP32 ke komputer Anda menggunakan kabel data micro-USB / Type-C. Pilih board **ESP32 Dev Module**, tentukan **Port COM** yang sesuai, kemudian klik tombol **Upload** (tanda panah kanan). Buka **Serial Monitor** pada baudrate `115200` untuk memonitor komunikasi!

---

## 📝 Penjelasan Logika Arsitektur Kode

### 1. `firebase-config.js`
Menggunakan **Modular SDK (v10.12.2)** yang mengisolasi enkapsulasi data secara aman. Fungsi `initializeApp()` menerima objek kredensial milik Firebase untuk kemudian dideklarasikan ke kelas `getDatabase()` untuk memproses pertukaran streaming Realtime Database.

### 2. `script.js`
Merupakan otak pengendali dashboard. Fungsi intinya meliputi:
* **Firebase Listeners**: Menggunakan event `onValue()` untuk menangani sinkronisasi sensor dan relay dari cloud database secara asinkron tanpa menahan thread browser.
* **Web Speech Command Processor**: Membaca frekuensi gelombang vokal pengguna menggunakan modul web browser `webkitSpeechRecognition`, mengubahnya ke representasi string, menyamakan pola kalimat perintah, lalu menembakkan nilai `1/0`/Boolean langsung ke database.
* **Smart ESP32 Offline Detector**: Menguji selisih waktu mutakhir pembaruan data sensor. Jika selisih waktu antara waktu sekarang dengan timestamp sensor teranyar melampaui `15 detik`, sistem berasumsi ESP32 kehilangan daya atau internet.

### 3. `ESP32_Firebase.ino`
Berjalan sebagai pemroses fisik mikro-kontroler. Diperkaya dengan fungsi `Firebase.RTDB.beginStream` yang bertindak sebagai Web Socket Client di sisi perangkat keras, mendengarkan perubahan node `/relay` secara non-blocking sehingga relay berbunyi seketika saat tombol website disentuh.

---

## 🎓 Tips Untuk Presentasi Sidang / Tugas Kampus

Saat ditanya dosen penguji, kuasai jawaban kunci berikut:
1. **Mengapa memilih Firebase Realtime Database dibanding Firestore?**
   * *Jawaban*: Firebase Realtime Database menggunakan protokol **WebSockets** (koneksi terus terbuka satu arah yang sangat ringan), sehingga sangat unggul untuk latency mendekati 0ms dalam sinkronisasi IoT switch. Dibandingkan Firestore yang berbasis penulisan dokumen berstruktur dokumen-koleksi yang lambat dan berbiaya overhead tinggi.
2. **Bagaimana cara menangani kondisi lost-connection pada mikrokontroler?**
   * *Jawaban*: Pada kode Arduino setup terdapat pemanggilan metode `Firebase.reconnectWiFi(true);`. Ini menginstruksikan modul internal ESP32 ESP-IDF untuk secara mandiri mencoba menyambung ulang ke pemancar WiFi tanpa harus mematikan mikro-kontroler secara manual.
3. **Bagaimana asisten suara bekerja secara akurat?**
   * *Jawaban*: Program memanfaatkan modul bawaan browser Google Chrome yaitu `Web Speech API` yang ditenagai oleh mesin pengenal suara cloud milik Google. Analisis string diperkuat dengan metode normalisasi teks seperti konversi ke huruf kecil (`toLowerCase`) dan pembersihan spasi (`trim`), serta penggantian variasi kata angka ("satu" menjadi "1").

*Semoga sukses dengan presentasi projek Smart Home IoT Anda! Jika Anda menyukai desain ini, berikan masukan positif untuk pengembangan lebih lanjut.*
