/**
 * Smart Home IoT Dashboard - Premium Core Script
 * Menggunakan Firebase Modular SDK v10.12.2 & Vanilla ES6 JavaScript
 * Pengembang: Senior Full Stack Developer & IoT Engineer Template
 */

// Import Database Instance dari Config
import { db } from "./firebase-config.js";

// Import Firebase Database modul-modul yang dibutuhkan dari gstatic
import { 
  ref, 
  onValue, 
  set, 
  update 
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

// ==========================================================================
// STATE MANAGEMENT & KONSTANTA global
// ==========================================================================
const DOM = {
  loaderScreen: document.getElementById("loader-screen"),
  digitalClock: document.getElementById("digital-clock"),
  digitalDate: document.getElementById("digital-date"),
  
  // Status Elements
  firebaseDot: document.getElementById("firebase-dot"),
  firebaseStatus: document.getElementById("firebase-status"),
  esp32Dot: document.getElementById("esp32-dot"),
  esp32Status: document.getElementById("esp32-status"),
  
  // Sensors Elements
  tempVal: document.getElementById("temp-val"),
  tempStatus: document.getElementById("temp-status"),
  tempGauge: document.getElementById("temp-gauge-ring"),
  humidityVal: document.getElementById("humidity-val"),
  humidityStatus: document.getElementById("humidity-status"),
  humidityGauge: document.getElementById("humidity-gauge-ring"),
  
  // Voice Command Elements
  btnMic: document.getElementById("btn-microphone"),
  micIcon: document.getElementById("mic-icon"),
  micPulse: document.getElementById("mic-pulse"),
  speechResult: document.getElementById("speech-result"),
  voiceIndicator: document.getElementById("voice-indicator"),
  
  // Shortcut Buttons
  btnAllOn: document.getElementById("btn-all-on"),
  btnAllOff: document.getElementById("btn-all-off"),
  
  // Toast Container
  toastContainer: document.getElementById("toast-container")
};

// State Aplikasi
let appState = {
  firebaseConnected: false,
  esp32Online: false,
  lastSensorTimestamp: 0,
  esp32OnlineTimeoutSec: 15, // Timeout untuk mendeteksi ESP32 mati (15 detik)
  relays: {
    relay1: 0,
    relay2: 0,
    relay3: 0,
    relay4: 0
  },
  sensor: {
    temperature: 0.0,
    humidity: 0
  },
  voiceListening: false
};

// ==========================================================================
// TOAST NOTIFICATION SYSTEM (Premium UI)
// ==========================================================================
function showToast(title, message, type = "success") {
  const toast = document.createElement("div");
  toast.className = "toast-in pointer-events-auto flex items-center gap-3 w-full p-4 rounded-xl bg-slate-900/90 border border-slate-800 backdrop-blur-xl shadow-2xl transition-all duration-300";
  
  let iconClass = "fa-circle-check text-emerald-400";
  let borderGlow = "shadow-[0_0_15px_rgba(16,185,129,0.15)]";
  
  if (type === "error") {
    iconClass = "fa-circle-exclamation text-rose-400";
    borderGlow = "shadow-[0_0_15px_rgba(239,110,110,0.15)]";
    toast.classList.add("border-rose-500/30");
  } else if (type === "warning") {
    iconClass = "fa-triangle-exclamation text-amber-400";
    borderGlow = "shadow-[0_0_15px_rgba(245,158,11,0.15)]";
    toast.classList.add("border-amber-500/30");
  } else if (type === "info") {
    iconClass = "fa-circle-info text-cyan-400";
    borderGlow = "shadow-[0_0_15px_rgba(6,182,212,0.15)]";
    toast.classList.add("border-cyan-500/30");
  } else if (type === "voice") {
    iconClass = "fa-microphone text-purple-400 animate-pulse";
    borderGlow = "shadow-[0_0_15px_rgba(168,85,247,0.25)]";
    toast.classList.add("border-purple-500/40");
  } else {
    toast.classList.add("border-emerald-500/30");
  }

  toast.classList.add(...borderGlow.split(" "));

  toast.innerHTML = `
    <div class="flex items-center justify-center w-10 h-10 rounded-lg bg-slate-950 border border-slate-800/80">
      <i class="fa-solid ${iconClass} text-lg"></i>
    </div>
    <div class="flex-1">
      <h4 class="text-xs font-bold text-white tracking-wide uppercase">${title}</h4>
      <p class="text-2xs text-slate-400 mt-0.5 leading-snug">${message}</p>
    </div>
    <button class="text-slate-500 hover:text-white transition-colors cursor-pointer p-1">
      <i class="fa-solid fa-xmark text-sm"></i>
    </button>
  `;

  // Klik untuk menutup toast secara manual
  const closeBtn = toast.querySelector("button");
  closeBtn.addEventListener("click", () => {
    dismissToast(toast);
  });

  DOM.toastContainer.appendChild(toast);

  // Auto close setelah 4 detik
  setTimeout(() => {
    dismissToast(toast);
  }, 4000);
}

function dismissToast(toast) {
  if (!toast.parentNode) return;
  toast.classList.remove("toast-in");
  toast.classList.add("toast-out");
  setTimeout(() => {
    if (toast.parentNode) {
      toast.remove();
    }
  }, 350);
}

// ==========================================================================
// CLOCK & LOCAL DATE CENTER (Bahasa Indonesia)
// ==========================================================================
function updateClock() {
  const now = new Date();
  
  // Format jam (HH:MM:SS)
  const hours = String(now.getHours()).padStart(2, "0");
  const minutes = String(now.getMinutes()).padStart(2, "0");
  const seconds = String(now.getSeconds()).padStart(2, "0");
  DOM.digitalClock.textContent = `${hours}:${minutes}:${seconds}`;

  // Format tanggal (MINGGU, 14 JUNI 2026)
  const daysInID = ["MINGGU", "SENIN", "SELASA", "RABU", "KAMIS", "JUMAT", "SABTU"];
  const monthsInID = [
    "JANUARI", "FEBRUARI", "MARET", "APRIL", "MEI", "JUNI", 
    "JULI", "AGUSTUS", "SEPTEMBER", "OKTOBER", "NOVEMBER", "DESEMBER"
  ];
  const dayName = daysInID[now.getDay()];
  const dateNum = now.getDate();
  const monthName = monthsInID[now.getMonth()];
  const yearNum = now.getFullYear();

  DOM.digitalDate.textContent = `${dayName}, ${dateNum} ${monthName} ${yearNum}`;
}

// Jalankan jam secara live
setInterval(updateClock, 1000);
updateClock();

// ==========================================================================
// MONITORING SENSOR GAUGE RENDERER
// ==========================================================================
function updateSensorUI(temperature, humidity) {
  // 1. Rendering temperature (Suhu)
  const tempFloat = parseFloat(temperature).toFixed(1);
  DOM.tempVal.textContent = tempFloat;
  
  // Hitung status kenyamanan suhu
  let tempStatusText = "Normal";
  let tempStatusClass = "text-slate-400";
  if (tempFloat > 33) {
    tempStatusText = "Suhu Sangat Panas!";
    tempStatusClass = "text-orange-400";
  } else if (tempFloat < 20) {
    tempStatusText = "Suhu Sangat Dingin";
    tempStatusClass = "text-cyan-400";
  } else {
    tempStatusText = "Suhu Ideal & Nyaman";
    tempStatusClass = "text-emerald-400";
  }
  
  DOM.tempStatus.textContent = `Status: ${tempStatusText}`;
  DOM.tempStatus.className = `text-xs font-mono mt-2 ${tempStatusClass}`;

  // Update visual temperature gauge arc
  // Radius lingkaran r=40, Keliling (circumference) = 251.2
  // Kita asumsikan suhu berada di rentang 0-50 derajat celcius sebagai batas gauge 100%
  const maxTempRange = 50.0;
  const tempPercent = Math.min(100, Math.max(0, (tempFloat / maxTempRange) * 100));
  const tempStrokeOffset = 251.2 - (tempPercent / 100) * 251.2;
  DOM.tempGauge.style.strokeDashoffset = tempStrokeOffset;

  // 2. Rendering humidity (Kelembaban)
  const humInt = parseInt(humidity);
  DOM.humidityVal.textContent = humInt;

  let humStatusText = "Ideal";
  let humStatusClass = "text-slate-400";
  if (humInt > 75) {
    humStatusText = "Kelembaban Tinggi (Lembab)";
    humStatusClass = "text-blue-400";
  } else if (humInt < 40) {
    humStatusText = "Kelembaban Rendah (Kering)";
    humStatusClass = "text-amber-400";
  } else {
    humStatusText = "Sangat Nyaman / Ideal";
    humStatusClass = "text-emerald-400";
  }

  DOM.humidityStatus.textContent = `Status: ${humStatusText}`;
  DOM.humidityStatus.className = `text-xs font-mono mt-2 ${humStatusClass}`;

  // Update visual humidity gauge arc
  const humPercent = Math.min(100, Math.max(0, humInt));
  const humStrokeOffset = 251.2 - (humPercent / 100) * 251.2;
  DOM.humidityGauge.style.strokeDashoffset = humStrokeOffset;
}

// ==========================================================================
// STATUS KONEKSI ESP32 (DYNAMIC ONLINE/OFFLINE DETECTOR)
// ==========================================================================
/**
 * Untuk mendeteksi ESP32 Online/Offline tanpa polling boros data:
 * Setiap kali menerima data sensor baru, kita update timestamp terakhir diterima.
 * Jika tidak ada data sensor masuk selama 15 detik, ESP32 dianggap Offline.
 */
function updateEsp32Heartbeat() {
  appState.lastSensorTimestamp = Date.now();
  
  if (!appState.esp32Online) {
    appState.esp32Online = true;
    DOM.esp32Status.textContent = "ONLINE";
    DOM.esp32Status.className = "text-emerald-400 font-bold";
    DOM.esp32Dot.className = "w-2.5 h-2.5 rounded-full pulse-green animate-pulse";
    showToast("Perangkat Terdeteksi", "ESP32 telah terhubung ke jaringan IoT", "info");
  }
}

// Check periodik untuk deteksi offline ESP32
setInterval(() => {
  if (appState.esp32Online) {
    const elapsedSeconds = (Date.now() - appState.lastSensorTimestamp) / 1000;
    if (elapsedSeconds > appState.esp32OnlineTimeoutSec) {
      appState.esp32Online = false;
      DOM.esp32Status.textContent = "OFFLINE";
      DOM.esp32Status.className = "text-red-400 font-bold";
      DOM.esp32Dot.className = "w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse shadow-[0_0_8px_rgba(239,68,68,0.7)]";
      showToast("Perangkat Terputus", "ESP32 Offline atau kehilangan jaringan internet", "error");
    }
  }
}, 5000);

// ==========================================================================
// RELAY CONTROL BOARD ENGINE
// ==========================================================================
/**
 * Update UI Relay secara dinamis berdasarkan data dari Firebase
 */
function updateRelayUI(relayId, value) {
  const relayNum = relayId.replace("relay", "");
  const card = document.getElementById(`relay-card-${relayNum}`);
  if (!card) return;

  const lampContainer = card.querySelector(".lamp-container");
  const lampIcon = card.querySelector(".lamp-icon");
  const statusBadge = card.querySelector(".status-badge");
  
  // Perbarui state lokal
  appState.relays[relayId] = value;

  if (value === 1) {
    // Nyalakan visual relay
    card.classList.add("active-relay");
    lampContainer.classList.add("active-bulb-container");
    lampIcon.className = "fa-solid fa-lightbulb text-xl active-bulb lamp-icon transition-all duration-500";
    statusBadge.textContent = "AKTIF";
    statusBadge.className = "status-badge text-2xs font-mono uppercase bg-emerald-950/40 border border-emerald-500/40 text-emerald-400 px-2.5 py-1 rounded-full shadow-[0_0_10px_rgba(16,185,129,0.15)]";
  } else {
    // Matikan visual relay
    card.classList.remove("active-relay");
    lampContainer.classList.remove("active-bulb-container");
    lampIcon.className = "fa-solid fa-lightbulb text-xl text-slate-600 lamp-icon transition-all duration-500";
    statusBadge.textContent = "NONAKTIF";
    statusBadge.className = "status-badge text-2xs font-mono uppercase bg-slate-950 border border-slate-800 text-slate-400 px-2.5 py-1 rounded-full px-2";
  }
}

/**
 * Mengirimkan data relay ke Firebase Realtime Database
 */
function sendRelayCommand(relayId, value) {
  const dbPath = `relay/${relayId}`;
  
  set(ref(db, dbPath), value)
    .then(() => {
      // Command Berhasil dikirim
    })
    .catch((error) => {
      showToast("Gagal Mengirim Perintah", `Koneksi database bermasalah: ${error.message}`, "error");
    });
}

/**
 * Pasang Event Listeners ke tombol-tombol Relay Card
 */
function initRelayController() {
  const relayIds = ["relay1", "relay2", "relay3", "relay4"];
  
  relayIds.forEach((relayId) => {
    const relayNum = relayId.replace("relay", "");
    const card = document.getElementById(`relay-card-${relayNum}`);
    if (!card) return;

    const btnOn = card.querySelector(".btn-on");
    const btnOff = card.querySelector(".btn-off");

    btnOn.addEventListener("click", () => {
      if (appState.relays[relayId] === 1) return; // Sudah On, abaikan
      sendRelayCommand(relayId, 1);
      showToast(`Saklar ${relayNum} Ditekan`, `Mengaktifkan relay ${relayNum}`, "info");
    });

    btnOff.addEventListener("click", () => {
      if (appState.relays[relayId] === 0) return; // Sudah Off, abaikan
      sendRelayCommand(relayId, 0);
      showToast(`Saklar ${relayNum} Ditekan`, `Menonaktifkan relay ${relayNum}`, "info");
    });
  });

  // Shortcut Nyalakan Semua Lampu
  DOM.btnAllOn.addEventListener("click", () => {
    const commands = {
      "relay/relay1": 1,
      "relay/relay2": 1,
      "relay/relay3": 1,
      "relay/relay4": 1
    };
    update(ref(db), commands)
      .then(() => {
        showToast("Gerbang IoT Dipicu", "Seluruh Relay Rumah Diaktifkan!", "success");
      })
      .catch((err) => {
        showToast("Gagal Dipicu", err.message, "error");
      });
  });

  // Shortcut Matikan Semua Lampu
  DOM.btnAllOff.addEventListener("click", () => {
    const commands = {
      "relay/relay1": 0,
      "relay/relay2": 0,
      "relay/relay3": 0,
      "relay/relay4": 0
    };
    update(ref(db), commands)
      .then(() => {
        showToast("Gerbang IoT Dipicu", "Seluruh Relay Rumah Dinonaktifkan!", "warning");
      })
      .catch((err) => {
        showToast("Gagal Dipicu", err.message, "error");
      });
  });
}

// ==========================================================================
// VOICE COMMAND CENTER (Web Speech API)
// ==========================================================================
function initVoiceCommand() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  
  if (!SpeechRecognition) {
    DOM.btnMic.style.display = "none";
    DOM.speechResult.textContent = "Speech Recognition tidak didukung di browser ini. Gunakan google Chrome.";
    DOM.voiceIndicator.textContent = "Unsupported";
    DOM.voiceIndicator.className = "text-2xs font-mono bg-rose-950/40 border border-rose-500/20 text-rose-400 px-2 py-0.5 rounded-full uppercase tracking-wider";
    return;
  }

  const recognition = new SpeechRecognition();
  recognition.lang = "id-ID"; // Standard Bahasa Indonesia
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;

  // Toggle mode mendengarkan microphone
  DOM.btnMic.addEventListener("click", () => {
    if (appState.voiceListening) {
      recognition.stop();
    } else {
      try {
        recognition.start();
      } catch (err) {
        showToast("Error Mic", "Mikrofon sudah berjalan atau diblokir izinnya", "error");
      }
    }
  });

  recognition.onstart = () => {
    appState.voiceListening = true;
    DOM.micIcon.className = "fa-solid fa-microphone text-xl text-purple-400";
    DOM.btnMic.classList.add("mic-active");
    DOM.micPulse.classList.remove("hidden");
    DOM.voiceIndicator.textContent = "LISTENING...";
    DOM.voiceIndicator.className = "text-2xs font-mono bg-purple-950/60 border border-purple-500/50 text-purple-400 px-2 py-0.5 rounded-full uppercase tracking-wider animate-pulse";
    DOM.speechResult.innerHTML = `Mendengarkan... <span class="speech-wave"><span class="speech-bar"></span><span class="speech-bar"></span><span class="speech-bar"></span><span class="speech-bar"></span><span class="speech-bar"></span></span>`;
    showToast("Asisten Suara Aktif", "Ucapkan kontrol lampu...", "voice");
  };

  recognition.onend = () => {
    appState.voiceListening = false;
    DOM.micIcon.className = "fa-solid fa-microphone text-xl text-slate-300";
    DOM.btnMic.classList.remove("mic-active");
    DOM.micPulse.classList.add("hidden");
    DOM.voiceIndicator.textContent = "READY";
    DOM.voiceIndicator.className = "text-2xs font-mono bg-purple-950/40 border border-purple-500/20 text-purple-400 px-2 py-0.5 rounded-full uppercase tracking-wider";
  };

  recognition.onresult = (event) => {
    const rawSpeechString = event.results[0][0].transcript;
    const commandText = rawSpeechString.toLowerCase().trim();
    DOM.speechResult.textContent = `"${rawSpeechString}"`;

    executeVoiceCommand(commandText);
  };

  recognition.onerror = (event) => {
    DOM.speechResult.textContent = "Suara tidak terdengar dengan jelas. Coba lagi...";
    showToast("Command Error", `Komunikasi asisten terputus: ${event.error}`, "error");
  };
}

/**
 * Memproses string hasil translate suara menjadi perintah relasi database
 */
function executeVoiceCommand(commandText) {
  // Buat mapping variasi perintah (misal 'lampu satu' vs 'lampu 1')
  const mapWordToNum = (text) => {
    return text
      .replace(/satu/g, "1")
      .replace(/dua/g, "2")
      .replace(/tiga/g, "3")
      .replace(/empat/g, "4");
  };

  const normalizedCommand = mapWordToNum(commandText);
  let matched = false;
  let responseMsg = "";

  // Perintah Lampu Tunggal ON
  for (let i = 1; i <= 4; i++) {
    const phraseOn = `nyalakan lampu ${i}`;
    const phraseHidup = `hidupkan lampu ${i}`;
    
    if (normalizedCommand.includes(phraseOn) || normalizedCommand.includes(phraseHidup)) {
      sendRelayCommand(`relay${i}`, 1);
      responseMsg = `Menyalakan Lampu ${i}`;
      matched = true;
      break;
    }
  }

  // Perintah Lampu Tunggal OFF
  if (!matched) {
    for (let i = 1; i <= 4; i++) {
      const phraseOff = `matikan lampu ${i}`;
      const phrasePadam = `padamkan lampu ${i}`;
      
      if (normalizedCommand.includes(phraseOff) || normalizedCommand.includes(phrasePadam)) {
        sendRelayCommand(`relay${i}`, 0);
        responseMsg = `Mematikan Lampu ${i}`;
        matched = true;
        break;
      }
    }
  }

  // Perintah Semua Lampu ON
  if (!matched) {
    if (normalizedCommand.includes("nyalakan semua") || normalizedCommand.includes("hidupkan semua")) {
      const updates = {
        "relay/relay1": 1,
        "relay/relay2": 1,
        "relay/relay3": 1,
        "relay/relay4": 1
      };
      update(ref(db), updates);
      responseMsg = "Menyalakan seluruh lampu rumah!";
      matched = true;
    }
  }

  // Perintah Semua Lampu OFF
  if (!matched) {
    if (normalizedCommand.includes("matikan semua") || normalizedCommand.includes("padamkan semua")) {
      const updates = {
        "relay/relay1": 0,
        "relay/relay2": 0,
        "relay/relay3": 0,
        "relay/relay4": 0
      };
      update(ref(db), updates);
      responseMsg = "Mematikan seluruh lampu rumah!";
      matched = true;
    }
  }

  // Berikan feedback kepada pengguna melalui Toast
  if (matched) {
    showToast("Perintah Dikenali", responseMsg, "success");
  } else {
    showToast("Perintah Tidak Dikenali", `Ucapkan instruksi dengan jelas sesuai standar (contoh: "Nyalakan lampu 1")`, "warning");
  }
}

// ==========================================================================
// FIREBASE REALTIME LISTENERS & STATE SYNCHRONIZER
// ==========================================================================
function initFirebaseListeners() {
  // 1. Monitor Status Koneksi Firebase (Info Node)
  const connectedRef = ref(db, ".info/connected");
  onValue(connectedRef, (snap) => {
    if (snap.val() === true) {
      appState.firebaseConnected = true;
      DOM.firebaseStatus.textContent = "CONNECTED";
      DOM.firebaseStatus.className = "text-emerald-400 font-bold";
      DOM.firebaseDot.className = "w-2.5 h-2.5 rounded-full pulse-green animate-pulse";
      
      // Hilangkan loading screen saat database terhubung pertama kali
      setTimeout(() => {
        if (DOM.loaderScreen) {
          DOM.loaderScreen.classList.add("opacity-0 shadow-none");
          setTimeout(() => {
            DOM.loaderScreen.remove();
          }, 700);
        }
      }, 800);
      
      showToast("Tersambung ke Database", "Firebase Realtime Database berhasil terkoneksi", "success");
    } else {
      appState.firebaseConnected = false;
      DOM.firebaseStatus.textContent = "DISCONNECTED";
      DOM.firebaseStatus.className = "text-red-400 font-bold";
      DOM.firebaseDot.className = "w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse shadow-[0_0_8px_rgba(239,68,68,0.7)]";
      
      showToast("Kehilangan Koneksi", "Meredam kegagalan transmisi, bersiap reconnecting...", "warning");
    }
  });

  // 2. Monitor Node Relay Dinamis
  const relayRef = ref(db, "relay");
  onValue(relayRef, (snapshot) => {
    const data = snapshot.val();
    if (data) {
      const dbRelayIds = ["relay1", "relay2", "relay3", "relay4"];
      dbRelayIds.forEach((id) => {
        if (data[id] !== undefined && data[id] !== null) {
          // Hanya trigger update jika nilainya berubah
          if (appState.relays[id] !== data[id]) {
            const oldValue = appState.relays[id];
            updateRelayUI(id, data[id]);
            
            // Berikan notifikasi jika bukan inisialisasi awal
            if (oldValue !== undefined) {
              const statusName = data[id] === 1 ? "MENYALA" : "PADAM";
              const relayNum = id.replace("relay", "");
              showToast(`Status Sinkronisasi`, `Relay ${relayNum} telah ${statusName} oleh client external / physical switch`, "info");
            }
          }
        }
      });
    }
  }, (error) => {
    showToast("Sistem Error", `Gagal sinkronisasi relay: ${error.message}`, "error");
  });

  // 3. Monitor Node Sensor (Temperature & Humidity)
  const sensorRef = ref(db, "sensor");
  onValue(sensorRef, (snapshot) => {
    const data = snapshot.val();
    if (data) {
      let temp = data.temperature !== undefined ? parseFloat(data.temperature) : appState.sensor.temperature;
      let hum = data.humidity !== undefined ? parseInt(data.humidity) : appState.sensor.humidity;
      
      // Deteksi perubahan data murni untuk pulse effect
      if (temp !== appState.sensor.temperature || hum !== appState.sensor.humidity) {
        updateEsp32Heartbeat();
      }

      appState.sensor.temperature = temp;
      appState.sensor.humidity = hum;

      updateSensorUI(temp, hum);
    }
  }, (error) => {
    showToast("Sistem Error", `Gagal membaca sensor: ${error.message}`, "error");
  });
}

// ==========================================================================
// SEEDING DEFAULT DATABASE STRUCTURE (Jika Kosong)
// ==========================================================================
/**
 * Untuk memastikan database memiliki struktur node awal yang utuh saat dijalankan.
 * Sangat membantu kelancaran demo presentasi langsung.
 */
function ensureDatabaseStructure() {
  const rootRef = ref(db, "/");
  onValue(rootRef, (snapshot) => {
    const data = snapshot.val();
    if (!data || !data.relay || !data.sensor) {
      console.log("Database kosong, menyemai data default...");
      
      const seedData = {
        relay: {
          relay1: 0,
          relay2: 0,
          relay3: 0,
          relay4: 0
        },
        sensor: {
          temperature: 28.5,
          humidity: 62
        }
      };

      set(rootRef, seedData)
        .then(() => {
          showToast("Seeds Database", "Data awal berhasil disemai ke Realtime Database", "info");
        })
        .catch((err) => {
          console.error("Gagal semai data default: ", err);
        });
    }
  }, {
    onlyOnce: true
  });
}

// ==========================================================================
// ORCHESTRATOR INISIALISASI UTAMA
// ==========================================================================
function initApp() {
  // Inisialisasi controller fisik lampu
  initRelayController();
  
  // Inisialisasi Voice recognition (Web Speech)
  initVoiceCommand();
  
  // Sambungkan database listeners
  initFirebaseListeners();
  
  // Semai data awal bila kosong
  ensureDatabaseStructure();
}

// Jalankan ketika seluruh aset DOM siap
window.addEventListener("DOMContentLoaded", initApp);
