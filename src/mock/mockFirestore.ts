/**
 * In-memory Firestore replacement for local testing.
 */
import { v4 as uuidv4 } from "uuid";

interface Message {
  id: string;
  chat_id: string;
  sender_id: string;
  text: string;
  edited: boolean;
  deleted: boolean;
  created_at: Date;
  updated_at: Date;
}

interface ReadReceipt {
  user_id: string;
  message_id: string;
  read_at: Date;
}

// chatId -> messageId -> Message
export const messages: Map<string, Map<string, Message>> = new Map();
// chatId -> messageId -> userId -> ReadReceipt
export const receipts: Map<string, Map<string, Map<string, ReadReceipt>>> = new Map();
// chatId -> { userId: messageId }
export const lastSeen: Map<string, Record<string, string>> = new Map();

function getMessages(chatId: string): Map<string, Message> {
  if (!messages.has(chatId)) messages.set(chatId, new Map());
  return messages.get(chatId)!;
}

export function sendMessage(chatId: string, senderId: string, text: string): string {
  const id = uuidv4();
  const now = new Date();
  getMessages(chatId).set(id, { id, chat_id: chatId, sender_id: senderId, text, edited: false, deleted: false, created_at: now, updated_at: now });
  return id;
}

export function getMessageList(chatId: string, limit: number): Message[] {
  return [...getMessages(chatId).values()]
    .sort((a, b) => b.created_at.getTime() - a.created_at.getTime())
    .slice(0, limit);
}

export function getMessage(chatId: string, messageId: string): Message | undefined {
  return getMessages(chatId).get(messageId);
}

export function markRead(chatId: string, messageId: string, userId: string): void {
  if (!receipts.has(chatId)) receipts.set(chatId, new Map());
  const byMsg = receipts.get(chatId)!;
  if (!byMsg.has(messageId)) byMsg.set(messageId, new Map());
  byMsg.get(messageId)!.set(userId, { user_id: userId, message_id: messageId, read_at: new Date() });
}

export function setLastSeen(chatId: string, userId: string, messageId: string): void {
  const current = lastSeen.get(chatId) ?? {};
  lastSeen.set(chatId, { ...current, [userId]: messageId });
}

export function editMsg(chatId: string, messageId: string, text: string): void {
  const msg = getMessage(chatId, messageId);
  if (msg) { msg.text = text; msg.edited = true; msg.updated_at = new Date(); }
}

export function deleteMsg(chatId: string, messageId: string): void {
  const msg = getMessage(chatId, messageId);
  if (msg) { msg.deleted = true; msg.text = ""; msg.updated_at = new Date(); }
}
