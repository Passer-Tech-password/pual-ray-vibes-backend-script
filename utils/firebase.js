// utils/firebase.js
const admin = require("firebase-admin");

let db = null;
let bucket = null;

try {
  if (!admin.apps.length) {
    const {
      FIREBASE_PROJECT_ID,
      FIREBASE_CLIENT_EMAIL,
      FIREBASE_PRIVATE_KEY,
      FIREBASE_STORAGE_BUCKET,
    } = process.env;

    if (
      !FIREBASE_PROJECT_ID ||
      !FIREBASE_CLIENT_EMAIL ||
      !FIREBASE_PRIVATE_KEY
    ) {
      console.warn("⚠️ Missing Firebase credentials. Check your .env file.");
    } else {
      // Fix private key format safely
      const formattedPrivateKey = FIREBASE_PRIVATE_KEY.replace(/\\n/g, "\n");

      admin.initializeApp({
        credential: admin.credential.cert({
          projectId: FIREBASE_PROJECT_ID,
          clientEmail: FIREBASE_CLIENT_EMAIL,
          privateKey: formattedPrivateKey,
        }),
        storageBucket: FIREBASE_STORAGE_BUCKET || undefined,
      });

      console.log("✅ Firebase Admin initialized successfully");
    }
  }

  db = admin.firestore();
  bucket = admin.storage().bucket();
} catch (error) {
  console.error("❌ Error initializing Firebase Admin:", error);
}

module.exports = { admin, db, bucket };


