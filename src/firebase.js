// firebase.js
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage"; // ✨ NUEVO
import { getFunctions } from "firebase/functions";

const firebaseConfig = {
    apiKey: "AIzaSyAmB5aHZpqlqUKZopbZ9vqSXoqMUkICxPI",
    authDomain: "sgc-negocio.firebaseapp.com",
    projectId: "sgc-negocio",
    storageBucket: "sgc-negocio.firebasestorage.app",  // ✅ NUEVO
    messagingSenderId: "13551233040",
    appId: "1:13551233040:web:5b10bf8d72e654f51dc295"
};

// Inicializar Firebase
const app = initializeApp(firebaseConfig);

// Exportar servicios
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
export const functionsInstance = getFunctions(app);