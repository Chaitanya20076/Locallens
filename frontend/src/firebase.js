
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyCUyR3qwZDOYt0LA9okXFG7_axokSR0ExQ",
  authDomain: "locallens-fb314.firebaseapp.com",
  projectId: "locallens-fb314",
  storageBucket: "locallens-fb314.firebasestorage.app",
  messagingSenderId: "228269822939",
  appId: "1:228269822939:web:95d8e5f5b7addf24384dfe"
};
const missingVariables = Object.entries(firebaseConfig)
  .filter(([, value]) => !value)
  .map(([key]) => key);

if (missingVariables.length) {
  throw new Error(
    `Missing Firebase environment variables: ${missingVariables.join(", ")}`
  );
}

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);

export default app;
