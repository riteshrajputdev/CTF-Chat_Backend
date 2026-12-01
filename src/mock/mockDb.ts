/**
 * In-memory store that replaces PostgreSQL for local testing.
 * Not for production use.
 */
import { v4 as uuidv4 } from "uuid";

interface User { id: string; username: string; email: string; created_at: Date }
interface Chat { id: string; type: "direct" | "group"; name?: string; created_at: Date }
interface ChatMember { chat_id: string; user_id: string; role: "member" | "admin"; joined_at: Date }

export const users: Map<string, User> = new Map();
export const chats: Map<string, Chat> = new Map();
export const members: ChatMember[] = [];

// Seed three users so we have UUIDs to work with immediately
const seed = [
  { id: "11111111-1111-1111-1111-111111111111", username: "alice", email: "alice@example.com" },
  { id: "22222222-2222-2222-2222-222222222222", username: "bob",   email: "bob@example.com"   },
  { id: "33333333-3333-3333-3333-333333333333", username: "carol", email: "carol@example.com" },
];
seed.forEach((u) => users.set(u.id, { ...u, created_at: new Date() }));

export function createUser(username: string, email: string): User {
  const user: User = { id: uuidv4(), username, email, created_at: new Date() };
  users.set(user.id, user);
  return user;
}

export function findDirectChat(userAId: string, userBId: string): string | null {
  for (const [chatId, chat] of chats) {
    if (chat.type !== "direct") continue;
    const chatMembers = members.filter((m) => m.chat_id === chatId).map((m) => m.user_id);
    if (chatMembers.includes(userAId) && chatMembers.includes(userBId)) return chatId;
  }
  return null;
}

export function createChat(type: "direct" | "group", name?: string): Chat {
  const chat: Chat = { id: uuidv4(), type, name, created_at: new Date() };
  chats.set(chat.id, chat);
  return chat;
}

export function addMember(chatId: string, userId: string, role: "member" | "admin" = "member"): void {
  members.push({ chat_id: chatId, user_id: userId, role, joined_at: new Date() });
}

export function isMember(chatId: string, userId: string): boolean {
  return members.some((m) => m.chat_id === chatId && m.user_id === userId);
}

export function userExists(userId: string): boolean {
  return users.has(userId);
}

export function getChatsForUser(userId: string) {
  return [...chats.values()]
    .filter((chat) => members.some((m) => m.chat_id === chat.id && m.user_id === userId))
    .map((chat) => ({
      ...chat,
      members: members.filter((m) => m.chat_id === chat.id).map((m) => m.user_id),
    }));
}
