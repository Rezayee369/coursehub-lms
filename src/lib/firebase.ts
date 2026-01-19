import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyBjEe9Fi8AsvPcmYAAMTkA0NH2NrZxEtfY",
  authDomain: "lms-mvp-49624.firebaseapp.com",
  projectId: "lms-mvp-49624",
  storageBucket: "lms-mvp-49624.firebasestorage.app",
  messagingSenderId: "1028427537889",
  appId: "1:1028427537889:web:18e7960f22d94f6ace86a0"
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
