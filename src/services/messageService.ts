import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { v4 as uuidv4 } from "uuid";
import { collections } from "../config/firebase";
import { AppError } from "../middleware/errorHandler";
import type { FirestoreMessage } from "../types";

/**
 * Persists a new message to Firestore and returns its ID.
 */
export async function sendMessage(
  chatId: string,
  senderId: string,
  text: string
): Promise<string> {
  if (!text.trim()) {
    throw new AppError(400, "Message text cannot be empty");
  }

  const messageId = uuidv4();
  const now = FieldValue.serverTimestamp();

  await collections.messages(chatId).doc(messageId).set({
    id: messageId,
    chat_id: chatId,
    sender_id: senderId,
    text: text.trim(),
    edited: false,
    deleted: false,
    created_at: now,
    updated_at: now,
  });

  return messageId;
}

/**
 * Retrieves messages for a chat ordered by timestamp descending.
 */
export async function getMessages(
  chatId: string,
  limit: number = 50
): Promise<FirestoreMessage[]> {
  const snap = await collections
    .messages(chatId)
    .orderBy("created_at", "desc")
    .limit(Math.min(limit, 100))
    .get();

  return snap.docs.map((doc) => doc.data() as FirestoreMessage);
}

/**
 * Records a read receipt for a user on a specific message.
 * Idempotent — repeated calls are safe.
 */
export async function markMessageRead(
  chatId: string,
  messageId: string,
  userId: string
): Promise<void> {
  const msgRef = collections.messages(chatId).doc(messageId);
  const msgSnap = await msgRef.get();

  if (!msgSnap.exists) {
    throw new AppError(404, "Message not found");
  }

  await collections.readReceipts(chatId, messageId).doc(userId).set({
    user_id: userId,
    message_id: messageId,
    read_at: FieldValue.serverTimestamp(),
  });
}

/**
 * Updates the last-seen message pointer for a user in a chat.
 */
export async function updateLastSeen(
  chatId: string,
  userId: string,
  messageId: string
): Promise<void> {
  const msgSnap = await collections.messages(chatId).doc(messageId).get();
  if (!msgSnap.exists) {
    throw new AppError(404, "Message not found");
  }

  await collections.chatMeta(chatId).set(
    { last_seen: { [userId]: messageId } },
    { merge: true }
  );
}

/**
 * Edits the text of an existing message. Only the original sender may edit.
 */
export async function editMessage(
  chatId: string,
  messageId: string,
  userId: string,
  newText: string
): Promise<void> {
  if (!newText.trim()) {
    throw new AppError(400, "Message text cannot be empty");
  }

  const msgRef = collections.messages(chatId).doc(messageId);
  const msgSnap = await msgRef.get();

  if (!msgSnap.exists) {
    throw new AppError(404, "Message not found");
  }

  const msg = msgSnap.data() as FirestoreMessage;

  if (msg.sender_id !== userId) {
    throw new AppError(403, "Only the sender can edit this message");
  }

  if (msg.deleted) {
    throw new AppError(400, "Cannot edit a deleted message");
  }

  await msgRef.update({
    text: newText.trim(),
    edited: true,
    updated_at: FieldValue.serverTimestamp(),
  });
}

/**
 * Soft-deletes a message. Only the sender may delete.
 */
export async function deleteMessage(
  chatId: string,
  messageId: string,
  userId: string
): Promise<void> {
  const msgRef = collections.messages(chatId).doc(messageId);
  const msgSnap = await msgRef.get();

  if (!msgSnap.exists) {
    throw new AppError(404, "Message not found");
  }

  const msg = msgSnap.data() as FirestoreMessage;

  if (msg.sender_id !== userId) {
    throw new AppError(403, "Only the sender can delete this message");
  }

  await msgRef.update({
    deleted: true,
    text: "",
    updated_at: FieldValue.serverTimestamp(),
  });
}

/**
 * Returns read receipts for a message.
 */
export async function getReadReceipts(
  chatId: string,
  messageId: string
): Promise<{ user_id: string; read_at: Timestamp }[]> {
  const snap = await collections.readReceipts(chatId, messageId).get();
  return snap.docs.map((doc) => doc.data() as { user_id: string; read_at: Timestamp });
}
