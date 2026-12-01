import admin from "firebase-admin";
import dotenv from "dotenv";

dotenv.config();

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert({
      projectId: process.env.FIREBASE_PROJECT_ID,
      privateKeyId: process.env.FIREBASE_PRIVATE_KEY_ID,
      privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n"),
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      clientId: process.env.FIREBASE_CLIENT_ID,
      clientX509CertUrl: process.env.FIREBASE_CLIENT_CERT_URL,
    } as admin.ServiceAccount),
  });
}

export const db = admin.firestore();

// Firestore collection references
export const collections = {
  messages: (chatId: string) => db.collection("chats").doc(chatId).collection("messages"),
  readReceipts: (chatId: string, messageId: string) =>
    db.collection("chats").doc(chatId).collection("messages").doc(messageId).collection("receipts"),
  chatMeta: (chatId: string) => db.collection("chat_meta").doc(chatId),
};

export default admin;
