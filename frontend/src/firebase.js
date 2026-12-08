import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyCUyR3qwZDOYt0LA9okXFG7_axokSR0ExQ",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "locallens-fb314.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "locallens-fb314",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "locallens-fb314.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "228269822939",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:269822939:web:95d8e5f5b7addf24384dfe",
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);

export default app;
