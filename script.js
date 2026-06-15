/**
 * Smart Home IoT Dashboard - Premium Core Script
 * Menggunakan Firebase Modular SDK v10.12.2 & Vanilla ES6 JavaScript
 * Pengembang: Senior Full Stack Developer & IoT Engineer Template
 */

// Import Database & Auth Instances dari Config
import { db, auth, googleProvider } from "./firebase-config.js";

// Import Firebase Auth & Database modul-modul yang dibutuhkan dari gstatic
import { 
  ref, 
  onValue, 
  set, 
  update 
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  signInWithPopup,
  updateProfile
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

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
  tempProgressBar: document.getElementById("temp-progress-bar"),
  humidityVal: document.getElementById("humidity-val"),
  humidityStatus: document.getElementById("humidity-status"),
  humidityGauge: document.getElementById("humidity-gauge-ring"),
  humidityProgressBar: document.getElementById("humidity-progress-bar"),
  
  // Voice Command Elements
  btnMic: document.getElementById("btn-microphone"),
  micIcon: document.getElementById("mic-icon"),
  micPulse: document.getElementById("mic-pulse"),
  speechResult: document.getElementById("speech-result"),
  voiceIndicator: document.getElementById("voice-indicator"),
  
  // Shortcut Buttons
  btnAllOn: document.getElementById("btn-all-on"),
  btnAllOff: document.getElementById("btn-all-off"),
  btnDisco: document.getElementById("btn-disco"),
  btnRotator: document.getElementById("btn-rotator"),
  iconDisco: document.getElementById("icon-disco"),
  iconRotator: document.getElementById("icon-rotator"),
  
  // Toast Container
  toastContainer: document.getElementById("toast-container"),
  
  // System Log Board
  systemLogsContainer: document.getElementById("system-logs-container"),

  // Auth Layout & Form Elements
  loginContainer: document.getElementById("login-container"),
  appContainer: document.getElementById("app-container"),
  tabLogin: document.getElementById("tab-login"),
  tabRegister: document.getElementById("tab-register"),
  formTitle: document.getElementById("form-title"),
  formSubtitle: document.getElementById("form-subtitle"),
  authForm: document.getElementById("auth-form"),
  formGroupName: document.getElementById("form-group-name"),
  authName: document.getElementById("auth-name"),
  authEmail: document.getElementById("auth-email"),
  authPassword: document.getElementById("auth-password"),
  passwordEyeIcon: document.getElementById("password-eye-icon"),
  btnTogglePassword: document.getElementById("btn-toggle-password"),
  btnAuthSubmit: document.getElementById("btn-auth-submit"),
  btnAuthText: document.getElementById("btn-auth-text"),
  btnGoogleLogin: document.getElementById("btn-google-login"),
  btnBypassDemo: document.getElementById("btn-bypass-demo"),
  authErrorPanel: document.getElementById("auth-error-panel"),
  authErrorMsg: document.getElementById("auth-error-msg"),
  
  // Header profile indicators
  userProfileWidget: document.getElementById("user-profile-widget"),
  userDisplayName: document.getElementById("user-display-name"),
  userEmailAddress: document.getElementById("user-email-address"),
  btnLogout: document.getElementById("btn-logout")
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
  voiceListening: false,
  
  // Auth State
  authMode: "login", // "login" atau "register"
  currentUser: null,
  isDemoMode: false,

  // System Auto Modes
  discoActive: false,
  discoInterval: null,
  rotatorActive: false,
  rotatorInterval: null,
  rotatorIndex: 0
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
// SYSTEM LOG ENGINE (Presentasi Akademik)
// ==========================================================================
function addSystemLog(message, type = "info") {
  const container = DOM.systemLogsContainer;
  if (!container) return;

  const now = new Date();
  const h = String(now.getHours()).padStart(2, "0");
  const m = String(now.getMinutes()).padStart(2, "0");
  const s = String(now.getSeconds()).padStart(2, "0");
  const timeStr = `[${h}:${m}:${s}]`;

  let colorClass = "text-cyan-400";
  if (type === "warning") colorClass = "text-amber-400";
  if (type === "error") colorClass = "text-rose-500 animate-pulse";
  if (type === "success") colorClass = "text-[#00f2ff]"; // Neon Cyan for success packet telemetry
  if (type === "voice") colorClass = "text-purple-400";

  const p = document.createElement("p");
  p.className = "leading-relaxed border-b border-white/[0.02] pb-1";
  p.innerHTML = `<span class="${colorClass} font-mono font-bold mr-1">${timeStr}</span> ${message}`;

  container.appendChild(p);

  // Batasi log maksimal 40 entri untuk performa optimal
  while (container.childNodes.length > 40) {
    container.removeChild(container.firstChild);
  }

  // Auto-scroll ke log terbaru secara instan
  container.scrollTop = container.scrollHeight;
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
    tempStatusClass = "text-[#00f2ff]";
  }
  
  DOM.tempStatus.textContent = `Status: ${tempStatusText}`;
  DOM.tempStatus.className = `text-xs font-mono mt-2 ${tempStatusClass}`;

  // Update visual temperature gauge arc
  const maxTempRange = 50.0;
  const tempPercent = Math.min(100, Math.max(0, (tempFloat / maxTempRange) * 100));
  if (DOM.tempGauge) {
    const tempStrokeOffset = 251.2 - (tempPercent / 100) * 251.2;
    DOM.tempGauge.style.strokeDashoffset = tempStrokeOffset;
  }
  // Update horizontal linear progress bar
  if (DOM.tempProgressBar) {
    DOM.tempProgressBar.style.width = `${tempPercent}%`;
  }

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
    humStatusClass = "text-[#ff00e5]";
  }

  DOM.humidityStatus.textContent = `Status: ${humStatusText}`;
  DOM.humidityStatus.className = `text-xs font-mono mt-2 ${humStatusClass}`;

  // Update visual humidity gauge arc
  const humPercent = Math.min(100, Math.max(0, humInt));
  if (DOM.humidityGauge) {
    const humStrokeOffset = 251.2 - (humPercent / 100) * 251.2;
    DOM.humidityGauge.style.strokeDashoffset = humStrokeOffset;
  }
  // Update horizontal linear progress bar
  if (DOM.humidityProgressBar) {
    DOM.humidityProgressBar.style.width = `${humPercent}%`;
  }

  // Log telemetry update event
  addSystemLog(`Telemetri Masuk - Suhu: ${tempFloat}°C (Ideal), Kelembaban: ${humInt}% (Nyaman)`, "success");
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
    addSystemLog("Hardware Link: ESP32 IoT Controller detected as ONLINE", "success");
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
      addSystemLog("Heartbeat Error: ESP32 connection timed out. Marked as OFFLINE", "error");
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
    card.classList.add("relay-active"); // Custom active glow styling
    lampContainer.classList.add("active-bulb-container");
    
    // Choose beautiful colors if Disco Ball mode is active
    let glowClass = "text-yellow-300 drop-shadow-[0_0_10px_rgba(253,224,71,0.6)]";
    if (appState.discoActive) {
      if (relayNum === "1") {
        glowClass = "text-cyan-400 drop-shadow-[0_0_15px_rgba(0,242,255,0.8)]";
      } else if (relayNum === "2") {
        glowClass = "text-pink-500 drop-shadow-[0_0_15px_rgba(236,72,153,0.8)]";
      } else if (relayNum === "3") {
        glowClass = "text-yellow-400 drop-shadow-[0_0_15px_rgba(250,204,21,0.8)]";
      } else if (relayNum === "4") {
        glowClass = "text-emerald-400 drop-shadow-[0_0_15px_rgba(52,211,153,0.8)]";
      }
    }
    
    lampIcon.className = `fa-solid fa-lightbulb text-xl active-bulb lamp-icon transition-all duration-300 ${glowClass}`;
    statusBadge.textContent = "AKTIF";
    statusBadge.className = "status-badge text-[9px] font-bold uppercase tracking-widest bg-emerald-950/40 border border-emerald-500/40 text-emerald-400 px-2 py-0.5 rounded shadow-[0_0_10px_rgba(16,185,129,0.15)]";
    
    // Silence logs during fast auto loops
    if (!appState.discoActive && !appState.rotatorActive) {
      addSystemLog(`Modul Relay: Relay Channel 0${relayNum} sukses DIANTARKAN (AKTIF/ON)`, "info");
    }
  } else {
    // Matikan visual relay
    card.classList.remove("relay-active");
    lampContainer.classList.remove("active-bulb-container");
    lampIcon.className = "fa-solid fa-lightbulb text-xl text-slate-600 lamp-icon transition-all duration-500";
    statusBadge.textContent = "NONAKTIF";
    statusBadge.className = "status-badge text-[9px] font-bold uppercase tracking-widest bg-slate-950 border border-slate-800 text-slate-400 px-2 py-0.5 rounded";
    
    // Silence logs during fast auto loops
    if (!appState.discoActive && !appState.rotatorActive) {
      addSystemLog(`Modul Relay: Relay Channel 0${relayNum} sukses DIPUTUSKAN (NONAKTIF/OFF)`, "warning");
    }
  }
}

/**
 * Mengirimkan data relay ke Firebase Realtime Database
 */
function sendRelayCommand(relayId, value) {
  const dbPath = `relay/${relayId}`;
  
  if (appState.isDemoMode) {
    updateRelayUI(relayId, value);
    showToast(`Mode Demo Aktif`, `Lampu ${relayId.replace("relay","")} diperbarui locally`, "info");
    return;
  }

  set(ref(db, dbPath), value)
    .then(() => {
      // Command Berhasil dikirim, let the listener handle the UI
    })
    .catch((error) => {
      console.warn("Firebase set error, fallback to local:", error);
      updateRelayUI(relayId, value);
      showToast("Kontrol Offline", `Relay sukses diubah locally (Cloud Database: ${error.message})`, "warning");
    });
}

/**
 * Menghentikan semua mode otomatis (Disco Ball / Rotator) dan kembali ke mode manual
 */
function stopSpecialModes(turnOffAllRelays = false) {
  // Clear Disco Ball Mode
  if (appState.discoInterval) {
    clearInterval(appState.discoInterval);
    appState.discoInterval = null;
  }
  if (appState.discoActive) {
    appState.discoActive = false;
    showToast("Disco Mode Nonaktif", "Kembali ke kontrol relay manual standard", "warning");
    addSystemLog("Auto Mode: Disco Ball sequence completed.", "warning");
  }
  if (DOM.btnDisco) {
    DOM.btnDisco.className = "py-2.5 px-3 border border-white/10 text-slate-300 hover:text-white hover:border-[#ff00e5]/40 text-[10px] font-bold rounded-lg uppercase transition-all duration-300 cursor-pointer active:scale-[0.98] flex items-center justify-center gap-1.5";
  }
  if (DOM.iconDisco) {
    DOM.iconDisco.className = "fa-solid fa-compact-disc";
  }

  // Clear Rotator Mode
  if (appState.rotatorInterval) {
    clearInterval(appState.rotatorInterval);
    appState.rotatorInterval = null;
  }
  if (appState.rotatorActive) {
    appState.rotatorActive = false;
    showToast("Rotator Mode Nonaktif", "Kembali ke kontrol relay manual standard", "warning");
    addSystemLog("Auto Mode: Rotator sequence completed.", "warning");
  }
  if (DOM.btnRotator) {
    DOM.btnRotator.className = "py-2.5 px-3 border border-white/10 text-slate-300 hover:text-white hover:border-emerald-500/40 text-[10px] font-bold rounded-lg uppercase transition-all duration-300 cursor-pointer active:scale-[0.98] flex items-center justify-center gap-1.5";
  }
  if (DOM.iconRotator) {
    DOM.iconRotator.className = "fa-solid fa-arrows-spin animate-[spin_4s_linear_infinite]";
  }

  // Double-check to reset lightbulb styles with updated normal theme colors
  const relayIds = ["relay1", "relay2", "relay3", "relay4"];
  relayIds.forEach((id) => {
    // Redraw the current state to clean up custom neon disco colors
    updateRelayUI(id, appState.relays[id]);
  });

  if (turnOffAllRelays) {
    if (appState.isDemoMode) {
      relayIds.forEach((id) => updateRelayUI(id, 0));
    } else {
      const commands = {
        "relay/relay1": 0,
        "relay/relay2": 0,
        "relay/relay3": 0,
        "relay/relay4": 0
      };
      update(ref(db), commands).catch((err) => console.warn(err));
    }
  }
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
      stopSpecialModes();
      if (appState.relays[relayId] === 1) return; // Sudah On, abaikan
      showToast(`Saklar ${relayNum} Ditekan`, `Mengaktifkan relay ${relayNum}`, "info");
      sendRelayCommand(relayId, 1);
    });

    btnOff.addEventListener("click", () => {
      stopSpecialModes();
      if (appState.relays[relayId] === 0) return; // Sudah Off, abaikan
      showToast(`Saklar ${relayNum} Ditekan`, `Menonaktifkan relay ${relayNum}`, "info");
      sendRelayCommand(relayId, 0);
    });
  });

  // Shortcut Nyalakan Semua Lampu
  DOM.btnAllOn.addEventListener("click", () => {
    stopSpecialModes();
    const relayIds = ["relay1", "relay2", "relay3", "relay4"];
    if (appState.isDemoMode) {
      relayIds.forEach((id) => updateRelayUI(id, 1));
      showToast("Gerbang IoT Dipicu", "Seluruh Relay Rumah Diaktifkan (Demo Mode)!", "success");
      return;
    }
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
        console.warn("Firebase update error, fallback to local:", err);
        relayIds.forEach((id) => updateRelayUI(id, 1));
        showToast("Gerbang IoT Dipicu", "Seluruh Relay Rumah Diaktifkan locally (Offline)", "warning");
      });
  });

  // Shortcut Matikan Semua Lampu
  DOM.btnAllOff.addEventListener("click", () => {
    stopSpecialModes();
    const relayIds = ["relay1", "relay2", "relay3", "relay4"];
    if (appState.isDemoMode) {
      relayIds.forEach((id) => updateRelayUI(id, 0));
      showToast("Gerbang IoT Dipicu", "Seluruh Relay Rumah Dinonaktifkan (Demo Mode)!", "warning");
      return;
    }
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
        console.warn("Firebase update error, fallback to local:", err);
        relayIds.forEach((id) => updateRelayUI(id, 0));
        showToast("Gerbang IoT Dipicu", "Seluruh Relay Rumah Dinonaktifkan locally (Offline)", "warning");
      });
  });

  // Disco Ball Toggle Button Listener
  if (DOM.btnDisco) {
    DOM.btnDisco.addEventListener("click", () => {
      if (appState.discoActive) {
        stopSpecialModes(true); // Matikan semuanya untuk safe-stop
      } else {
        // Stop dynamic modes first
        stopSpecialModes();
        
        // Start Disco Ball Mode
        appState.discoActive = true;
        DOM.btnDisco.className = "py-2.5 px-3 bg-gradient-to-r from-pink-500 to-purple-600 text-white border-[#ff00e5]/40 text-[10px] font-bold rounded-lg uppercase transition-all duration-300 cursor-pointer active:scale-[0.98] flex items-center justify-center gap-1.5 shadow-[0_0_15px_rgba(255,0,229,0.4)]";
        if (DOM.iconDisco) {
          DOM.iconDisco.className = "fa-solid fa-compact-disc animate-spin";
        }
        
        showToast("Disco Mode Aktif!", "Memutar spektrum pencahayaan party secara acak", "success");
        addSystemLog("Auto Mode: Disco Ball sequence activated. Let's party!", "success");

        appState.discoInterval = setInterval(() => {
          const relayIds = ["relay1", "relay2", "relay3", "relay4"];
          if (appState.isDemoMode) {
            relayIds.forEach((id) => {
              const randVal = Math.floor(Math.random() * 2);
              updateRelayUI(id, randVal);
            });
          } else {
            const randCommands = {};
            relayIds.forEach((id) => {
              randCommands[`relay/${id}`] = Math.floor(Math.random() * 2);
            });
            update(ref(db), randCommands).catch((err) => console.warn(err));
          }
        }, 450);
      }
    });
  }

  // Rotator Mode Toggle Button Listener
  if (DOM.btnRotator) {
    DOM.btnRotator.addEventListener("click", () => {
      if (appState.rotatorActive) {
        stopSpecialModes(true); // Matikan semuanya
      } else {
        // Stop dynamic modes first
        stopSpecialModes();
        
        // Start Rotator Mode
        appState.rotatorActive = true;
        appState.rotatorIndex = 0;
        DOM.btnRotator.className = "py-2.5 px-3 bg-gradient-to-r from-emerald-500 to-teal-600 text-slate-900 border-emerald-500/40 text-[10px] font-bold rounded-lg uppercase transition-all duration-300 cursor-pointer active:scale-[0.98] flex items-center justify-center gap-1.5 shadow-[0_0_15px_rgba(16,185,129,0.4)]";
        if (DOM.iconRotator) {
          DOM.iconRotator.className = "fa-solid fa-arrows-spin animate-spin";
        }
        
        showToast("Rotator Mode Aktif!", "Menyalakan relay secara sequential / chaser loop", "success");
        addSystemLog("Auto Mode: Sequential Rotator loop active.", "success");

        appState.rotatorInterval = setInterval(() => {
          const relayIds = ["relay1", "relay2", "relay3", "relay4"];
          const activeId = relayIds[appState.rotatorIndex];
          
          if (appState.isDemoMode) {
            relayIds.forEach((id) => {
              updateRelayUI(id, id === activeId ? 1 : 0);
            });
          } else {
            const stepCommands = {};
            relayIds.forEach((id) => {
              stepCommands[`relay/${id}`] = id === activeId ? 1 : 0;
            });
            update(ref(db), stepCommands).catch((err) => console.warn(err));
          }
          
          appState.rotatorIndex = (appState.rotatorIndex + 1) % 4;
        }, 700);
      }
    });
  }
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
 * Melakukan Text-to-Speech (TTS) asisten suara dalam Bahasa Indonesia
 */
function speakResponse(text) {
  if (!('speechSynthesis' in window)) {
    console.warn("Speech Synthesis tidak didukung di browser ini.");
    return;
  }

  // Batalkan suara yang sedang berbicara sebelumnya agar tidak tumpang tindih
  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "id-ID";
  
  // Ambil daftar suara dan cari yang berbahasa Indonesia jika ada
  const voices = window.speechSynthesis.getVoices();
  const idVoice = voices.find(v => v.lang.toLowerCase().replace('_', '-').startsWith('id'));
  if (idVoice) {
    utterance.voice = idVoice;
  }
  
  utterance.pitch = 1.05; // Sedikit lebih ramah/tinggi
  utterance.rate = 1.05;  // Sedikit lebih cepat agar tanggap
  
  window.speechSynthesis.speak(utterance);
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

  // 1. Perintah Disco Ball ON/OFF
  const isDiscoOff = normalizedCommand.includes("matikan disko") || 
                     normalizedCommand.includes("matikan disco") || 
                     normalizedCommand.includes("nonaktifkan disko") || 
                     normalizedCommand.includes("nonaktifkan disco") || 
                     normalizedCommand.includes("stop disko") || 
                     normalizedCommand.includes("stop disco") || 
                     normalizedCommand.includes("disko selesai") || 
                     normalizedCommand.includes("disco selesai");

  const isDiscoOn = !isDiscoOff && (
                     normalizedCommand.includes("nyalakan disko") || 
                     normalizedCommand.includes("nyalakan disco") || 
                     normalizedCommand.includes("aktifkan disko") || 
                     normalizedCommand.includes("aktifkan disco") || 
                     normalizedCommand.includes("mode disko") || 
                     normalizedCommand.includes("mode disco") || 
                     normalizedCommand.includes("disko ball") || 
                     normalizedCommand.includes("disco ball")
                    );

  if (isDiscoOff) {
    if (appState.discoActive) {
      if (DOM.btnDisco) DOM.btnDisco.click();
    } else {
      stopSpecialModes(true);
    }
    responseMsg = "Menonaktifkan Mode Disco Ball!";
    matched = true;
  } else if (isDiscoOn) {
    if (!appState.discoActive) {
      if (DOM.btnDisco) DOM.btnDisco.click();
    }
    responseMsg = "Mengaktifkan Mode Disco Ball!";
    matched = true;
  }

  // 2. Perintah Rotator Mode ON/OFF
  if (!matched) {
    const isRotatorOff = normalizedCommand.includes("matikan rotator") || 
                         normalizedCommand.includes("nonaktifkan rotator") || 
                         normalizedCommand.includes("stop rotator") || 
                         normalizedCommand.includes("rotator selesai") ||
                         normalizedCommand.includes("matikan mode rotator");

    const isRotatorOn = !isRotatorOff && (
                         normalizedCommand.includes("nyalakan rotator") || 
                         normalizedCommand.includes("aktifkan rotator") || 
                         normalizedCommand.includes("mode rotator") || 
                         normalizedCommand.includes("rotator mode") || 
                         normalizedCommand.includes("jalankan rotator")
                        );

    if (isRotatorOff) {
      if (appState.rotatorActive) {
        if (DOM.btnRotator) DOM.btnRotator.click();
      } else {
        stopSpecialModes(true);
      }
      responseMsg = "Menonaktifkan Mode Rotator!";
      matched = true;
    } else if (isRotatorOn) {
      if (!appState.rotatorActive) {
        if (DOM.btnRotator) DOM.btnRotator.click();
      }
      responseMsg = "Mengaktifkan Mode Rotator!";
      matched = true;
    }
  }

  // 3. Perintah Cek Sensor
  if (!matched) {
    if (normalizedCommand.includes("cek sensor") || 
        normalizedCommand.includes("status sensor") || 
        normalizedCommand.includes("berapa suhu") || 
        normalizedCommand.includes("suhu sekarang") || 
        normalizedCommand.includes("temperatur sekarang") || 
        normalizedCommand.includes("kelembapan sekarang") || 
        normalizedCommand.includes("kelembaban sekarang") || 
        normalizedCommand.includes("baca sensor") ||
        normalizedCommand.includes("informasi sensor")) {
      
      const temp = parseFloat(appState.sensor.temperature).toFixed(1);
      const hum = parseInt(appState.sensor.humidity);
      responseMsg = `Suhu saat ini adalah ${temp} derajat Celcius, dengan kelembaban ${hum} persen.`;
      matched = true;
    }
  }

  // 4. Perintah Lampu Tunggal ON
  if (!matched) {
    for (let i = 1; i <= 4; i++) {
      const phraseOn = `nyalakan lampu ${i}`;
      const phraseHidup = `hidupkan lampu ${i}`;
      
      if (normalizedCommand.includes(phraseOn) || normalizedCommand.includes(phraseHidup)) {
        stopSpecialModes();
        sendRelayCommand(`relay${i}`, 1);
        responseMsg = `Menyalakan Lampu ${i}`;
        matched = true;
        break;
      }
    }
  }

  // 5. Perintah Lampu Tunggal OFF
  if (!matched) {
    for (let i = 1; i <= 4; i++) {
       const phraseOff = `matikan lampu ${i}`;
       const phrasePadam = `padamkan lampu ${i}`;
      
       if (normalizedCommand.includes(phraseOff) || normalizedCommand.includes(phrasePadam)) {
         stopSpecialModes();
         sendRelayCommand(`relay${i}`, 0);
         responseMsg = `Mematikan Lampu ${i}`;
         matched = true;
         break;
       }
    }
  }

  // 6. Perintah Semua Lampu ON
  if (!matched) {
    if (normalizedCommand.includes("nyalakan semua") || normalizedCommand.includes("hidupkan semua")) {
      stopSpecialModes();
      const relayIds = ["relay1", "relay2", "relay3", "relay4"];
      if (appState.isDemoMode) {
        relayIds.forEach((id) => updateRelayUI(id, 1));
      } else {
        const updates = {
          "relay/relay1": 1,
          "relay/relay2": 1,
          "relay/relay3": 1,
          "relay/relay4": 1
        };
        update(ref(db), updates);
      }
      responseMsg = "Menyalakan seluruh lampu rumah!";
      matched = true;
    }
  }

  // 7. Perintah Semua Lampu OFF
  if (!matched) {
    if (normalizedCommand.includes("matikan semua") || normalizedCommand.includes("padamkan semua")) {
      stopSpecialModes();
      const relayIds = ["relay1", "relay2", "relay3", "relay4"];
      if (appState.isDemoMode) {
        relayIds.forEach((id) => updateRelayUI(id, 0));
      } else {
        const updates = {
          "relay/relay1": 0,
          "relay/relay2": 0,
          "relay/relay3": 0,
          "relay/relay4": 0
        };
        update(ref(db), updates);
      }
      responseMsg = "Mematikan seluruh lampu rumah!";
      matched = true;
    }
  }

  // Berikan feedback kepada pengguna melalui Toast
  if (matched) {
    showToast("Perintah Dikenali", responseMsg, "success");
    addSystemLog(`Voice Trigger: "${commandText}" → Sukses memproses: "${responseMsg}"`, "voice");
    speakResponse(responseMsg);
  } else {
    showToast("Perintah Tidak Dikenali", `Ucapkan instruksi dengan jelas sesuai standar (contoh: "Nyalakan lampu 1" atau "Nyalakan mode disko")`, "warning");
    addSystemLog(`Voice Trigger: "${commandText}" → Gagalan memparsing perintah`, "error");
    speakResponse("Maaf, perintah tidak dikenal.");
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
          DOM.loaderScreen.classList.add("opacity-0", "shadow-none");
          setTimeout(() => {
            DOM.loaderScreen.remove();
          }, 700);
        }
      }, 800);
      
      showToast("Tersambung ke Database", "Firebase Realtime Database berhasil terkoneksi", "success");
      addSystemLog("Firebase RTDB Link established successfully.", "success");
    } else {
      appState.firebaseConnected = false;
      DOM.firebaseStatus.textContent = "DISCONNECTED";
      DOM.firebaseStatus.className = "text-red-400 font-bold";
      DOM.firebaseDot.className = "w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse shadow-[0_0_8px_rgba(239,68,68,0.7)]";
      
      showToast("Kehilangan Koneksi", "Meredam kegagalan transmisi, bersiap reconnecting...", "warning");
      addSystemLog("Firebase RTDB Link lost. Attempting reconnection protocol...", "error");
    }
  });

  // 2. Monitor Node Relay Dinamis
  let isInitialRelayLoad = true;
  const relayRef = ref(db, "relay");
  onValue(relayRef, (snapshot) => {
    const data = snapshot.val();
    if (data) {
      const dbRelayIds = ["relay1", "relay2", "relay3", "relay4"];
      dbRelayIds.forEach((id) => {
        if (data[id] !== undefined && data[id] !== null) {
          const val = parseInt(data[id]);
          // Hanya trigger update jika nilainya berubah atau belum diinisialisasi
          if (isInitialRelayLoad || appState.relays[id] !== val) {
            const oldValue = appState.relays[id];
            updateRelayUI(id, val);
            
            // Berikan notifikasi jika bukan inisialisasi awal dan ada perbedaan aktual, serta tidak dalam mode otomatis (Disco/Rotator)
            if (!isInitialRelayLoad && oldValue !== undefined && oldValue !== val && !appState.discoActive && !appState.rotatorActive) {
              const statusName = val === 1 ? "MENYALA" : "PADAM";
              const relayNum = id.replace("relay", "");
              showToast(`Status Sinkronisasi`, `Relay ${relayNum} telah ${statusName} oleh client external / physical switch`, "info");
            }
          }
        }
      });
      isInitialRelayLoad = false;
    }
  }, (error) => {
    console.warn("Gagal sinkronisasi relay:", error.message);
    addSystemLog(`Sync Warning: Relay status offline/unauthorized`, "warning");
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
    console.warn("Gagal membaca sensor:", error.message);
    addSystemLog(`Sync Warning: Sensor data offline/unauthorized`, "warning");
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
// FIREBASE AUTHENTICATION CONTROLLER (Premium UI & Logic)
// ==========================================================================
function initAuthController() {
  const {
    tabLogin,
    tabRegister,
    formTitle,
    formSubtitle,
    authForm,
    formGroupName,
    authName,
    authEmail,
    authPassword,
    passwordEyeIcon,
    btnTogglePassword,
    btnAuthSubmit,
    btnAuthText,
    btnGoogleLogin,
    btnBypassDemo,
    authErrorPanel,
    authErrorMsg,
    btnLogout,
    loginContainer,
    appContainer,
    userProfileWidget,
    userDisplayName,
    userEmailAddress
  } = DOM;

  if (!authForm) return;

  // 1. Tab Navigation Toggler
  tabLogin.addEventListener("click", () => {
    appState.authMode = "login";
    tabLogin.className = "flex-1 pb-2 text-center text-xs uppercase tracking-wider font-bold text-[#00f2ff] border-b-2 border-[#00f2ff] transition-all duration-200 cursor-pointer";
    tabRegister.className = "flex-1 pb-2 text-center text-xs uppercase tracking-wider font-bold text-slate-400 border-b-2 border-transparent hover:text-white transition-all duration-200 cursor-pointer";
    formTitle.textContent = "Sign In to Dashboard";
    formSubtitle.textContent = "Sediakan kredensial akun yang valid untuk memulai";
    btnAuthText.textContent = "Sign In";
    formGroupName.classList.add("hidden");
    authName.removeAttribute("required");
    hideAuthError();
  });

  tabRegister.addEventListener("click", () => {
    appState.authMode = "register";
    tabRegister.className = "flex-1 pb-2 text-center text-xs uppercase tracking-wider font-bold text-[#00f2ff] border-b-2 border-[#00f2ff] transition-all duration-200 cursor-pointer";
    tabLogin.className = "flex-1 pb-2 text-center text-xs uppercase tracking-wider font-bold text-slate-400 border-b-2 border-transparent hover:text-white transition-all duration-200 cursor-pointer";
    formTitle.textContent = "Create New Account";
    formSubtitle.textContent = "Daftarkan email Anda untuk sinkronisasi cloud personal";
    btnAuthText.textContent = "Register Account";
    formGroupName.classList.remove("hidden");
    authName.setAttribute("required", "true");
    hideAuthError();
  });

  // 2. Toggle View Password Toggler
  btnTogglePassword.addEventListener("click", () => {
    if (authPassword.type === "password") {
      authPassword.type = "text";
      passwordEyeIcon.className = "fa-solid fa-eye-slash text-xs";
    } else {
      authPassword.type = "password";
      passwordEyeIcon.className = "fa-solid fa-eye text-xs";
    }
  });

  // 3. Form Submit Handler (Email & Password Authentication)
  authForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    hideAuthError();
    
    // Switch Visual Submit State
    btnAuthSubmit.disabled = true;
    const originalText = btnAuthText.textContent;
    btnAuthText.textContent = appState.authMode === "login" ? "Signing In..." : "Registering...";
    
    const email = authEmail.value.trim();
    const password = authPassword.value;
    const name = authName.value.trim();

    try {
      if (appState.authMode === "login") {
        // LogIn Action
        await signInWithEmailAndPassword(auth, email, password);
        showToast("Login Sukses", "Selamat datang kembali di dashboard MyRumah!", "success");
      } else {
        // Register Action
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        try {
          await updateProfile(userCredential.user, {
            displayName: name || "User MyRumah"
          });
        } catch (profileErr) {
          console.warn("Update profile skipped or limited:", profileErr);
        }
        showToast("Registrasi Berhasil", "Akun berhasil dibuat dan otomatis terhubung!", "success");
      }
    } catch (error) {
      console.error("Auth Failure:", error);
      let errorFriendlyMsg = error.message;
      
      // Indon Translate Error code
      if (error.code === "auth/invalid-credential" || error.code === "auth/wrong-password" || error.code === "auth/user-not-found") {
        errorFriendlyMsg = "Email atau kata sandi tidak valid. Sila periksa kembali.";
      } else if (error.code === "auth/email-already-in-use") {
        errorFriendlyMsg = "Alamat email ini sudah terdaftar oleh pengguna lain.";
      } else if (error.code === "auth/weak-password") {
        errorFriendlyMsg = "Kata sandi terlalu pendek. Minimum diperlukan 6 karakter.";
      } else if (error.code === "auth/invalid-email") {
        errorFriendlyMsg = "Format penulisan alamat email tidak valid.";
      }
      
      showAuthError(errorFriendlyMsg);
      showToast("Gagal Autentikasi", errorFriendlyMsg, "error");
    } finally {
      btnAuthSubmit.disabled = false;
      btnAuthText.textContent = originalText;
    }
  });

  // 4. Google Login Handler
  btnGoogleLogin.addEventListener("click", async () => {
    hideAuthError();
    try {
      await signInWithPopup(auth, googleProvider);
      showToast("Google Auth Sukses", "Berhasil login dengan akun Google Anda!", "success");
    } catch (error) {
      console.error("Google Auth Error:", error);
      if (error.code !== "auth/popup-closed-by-user") {
        showAuthError(`Koneksi Google gagal: ${error.message}`);
        showToast("Gagal Google Login", error.message, "error");
      }
    }
  });

  // 5. Bypass Demo Mode
  btnBypassDemo.addEventListener("click", () => {
    appState.isDemoMode = true;
    appState.currentUser = {
      displayName: "Guest Developer",
      email: "demo@myrumah.local"
    };
    
    // Transisi visual UI
    loginContainer.classList.add("hidden");
    appContainer.classList.remove("hidden");
    
    // Update user profile display
    userProfileWidget.classList.remove("hidden");
    userDisplayName.textContent = "Guest Developer";
    userEmailAddress.textContent = "DEMO BYPASS ACTIVE";
    
    showToast("Info Developer", "Mode demo diaktifkan secara offline tanpa akun", "info");
    addSystemLog("Security Bypass: Developer Demo session started.", "warning");
    
    // Start standard app flow
    startAppFlow();
  });

  // 6. Sign Out Handler
  btnLogout.addEventListener("click", async () => {
    if (appState.isDemoMode) {
      appState.isDemoMode = false;
      appState.currentUser = null;
      
      loginContainer.classList.remove("hidden");
      appContainer.classList.add("hidden");
      userProfileWidget.classList.add("hidden");
      
      showToast("Signed Out", "Berhasil keluar dari sesi Demo", "info");
      addSystemLog("User departed: Demo Session completed.", "warning");
    } else {
      try {
        await signOut(auth);
        showToast("Signed Out", "Anda telah keluar dengan aman dari dashboard", "success");
      } catch (err) {
        showToast("Sign Out Gagal", err.message, "error");
      }
    }
  });

  function showAuthError(msg) {
    authErrorPanel.classList.remove("hidden");
    authErrorMsg.textContent = msg;
  }

  function hideAuthError() {
    authErrorPanel.classList.add("hidden");
  }
}

// Global flag to track if real-time systems have already booted up
let appListenersActive = false;

function startAppFlow() {
  if (appListenersActive) return;
  appListenersActive = true;
  
  // Ambil data pertama
  initFirebaseListeners();
  ensureDatabaseStructure();
}

function handleAuthLifecycle() {
  const { loginContainer, appContainer, userProfileWidget, userDisplayName, userEmailAddress } = DOM;
  
  onAuthStateChanged(auth, (user) => {
    // Sembunyikan loader screen saat state autentikasi pertama kali diketahui
    if (DOM.loaderScreen) {
      DOM.loaderScreen.classList.add("opacity-0", "shadow-none");
      setTimeout(() => {
        DOM.loaderScreen.remove();
      }, 700);
    }
    
    if (user) {
      appState.currentUser = user;
      appState.isDemoMode = false;
      
      // Update info profil di navigation header
      const name = user.displayName || user.email.split("@")[0];
      userDisplayName.textContent = name;
      userEmailAddress.textContent = user.email;
      
      // Sembunyikan form login & tampilkan dashboard
      loginContainer.classList.add("hidden");
      appContainer.classList.remove("hidden");
      userProfileWidget.classList.remove("hidden");
      
      addSystemLog(`Session Active: Connected as @${user.email}`, "success");
      
      // Jalankan flow murni database listeners jika belum mendengarkan
      startAppFlow();
    } else {
      // Jika tidak ada user dan tidak dalam mode demo murni
      if (!appState.isDemoMode) {
        appState.currentUser = null;
        
        // Kembalikan visual ke layar Login
        loginContainer.classList.remove("hidden");
        appContainer.classList.add("hidden");
        userProfileWidget.classList.add("hidden");
      }
    }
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
  
  // Inisialisasi Auth Events & Inputs
  initAuthController();

  // Handle Firebase Auth Lifecycle monitor
  handleAuthLifecycle();

  // Log Successful Bootstrap
  addSystemLog("Smart Home IoT Client initialized. Boot complete.", "info");
}

// Jalankan ketika seluruh aset DOM siap
window.addEventListener("DOMContentLoaded", initApp);
