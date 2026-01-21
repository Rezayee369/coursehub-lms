
import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { initializeFirestore, memoryLocalCache, getFirestore, type Firestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: "AIzaSyBjEe9Fi8AsvPcmYAAMTkA0NH2NrZxEtfY",
  authDomain: "lms-mvp-49624.firebaseapp.com",
  projectId: "lms-mvp-49624",
  storageBucket: "lms-mvp-49624.firebasestorage.app",
  messagingSenderId: "1028427537889",
  appId: "1:1028427537889:web:18e7960f22d94f6ace86a0"
};

// Initialize Firebase
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const auth = getAuth(app);
const storage = getStorage(app);

let db: Firestore;

// This setup prevents Firestore from being initialized multiple times,
// which can happen in a development environment with hot-reloading.
try {
  db = initializeFirestore(app, {
    localCache: memoryLocalCache(),
  });
} catch (e) {
  // If it's already initialized, just get the instance.
  // This is safe to do.
  db = getFirestore(app);
}

export { app, auth, db, storage };
