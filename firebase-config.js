// firebase-config.js
// Firebase Realtime Database Configuration - Modular SDK v10.12.2
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getDatabase } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";
import { getAuth, GoogleAuthProvider } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

const firebaseConfig = {
    apiKey: "AIzaSyAbnCY3g22YXwAxyhIKaXhFUX8KontvZ0c",
    authDomain: "fir-iot-yusbii.firebaseapp.com",
    databaseURL: "https://fir-iot-yusbii-default-rtdb.asia-southeast1.firebasedatabase.app",
    projectId: "fir-iot-yusbii",
    storageBucket: "fir-iot-yusbii.firebasestorage.app",
    messagingSenderId: "450699840664",
    appId: "1:450699840664:web:ec10386c5ce7815cef14ed",
    measurementId: "G-8RS2PDMBDW"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Realtime Database
const db = getDatabase(app);

// Initialize Auth
const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

export { db, auth, googleProvider };
