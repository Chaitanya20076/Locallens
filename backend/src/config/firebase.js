import admin from "firebase-admin";

const encodedCredentials = process.env.FIREBASE_SERVICE_ACCOUNT_BASE64;

if (!encodedCredentials) {
  throw new Error("Missing FIREBASE_SERVICE_ACCOUNT_BASE64 in backend .env");
}

let serviceAccount;

try {
  serviceAccount = JSON.parse(
    Buffer.from(encodedCredentials, "base64").toString("utf8")
  );
} catch {
  throw new Error("Invalid Firebase service account Base64 credentials.");
}

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });
}

export const auth = admin.auth();
export const db = admin.firestore();
export default admin;
