/**
 * Standalone mock server — runs without real PostgreSQL or Firebase.
 * Uses in-memory stores. For local API testing only.
 *
 * Run: npx ts-node src/mock/mockServer.ts
 */

import express, { Request, Response, NextFunction } from "express";
import cors from "cors";
import { v4 as uuidv4 } from "uuid";
import * as db from "./mockDb";
import * as fs from "./mockFirestore";

const app = express();
app.use(cors());
app.use(express.json());

// ─── Helper ───────────────────────────────────────────────────────────────────
function err(res: Response, status: number, message: string) {
  res.status(status).json({ error: message });
}

// ─── Health ───────────────────────────────────────────────────────────────────
app.get("/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// ─── Seeded user IDs (printed on startup) ────────────────────────────────────
// alice: 11111111-1111-1111-1111-111111111111
// bob:   22222222-2222-2222-2222-222222222222
// carol: 33333333-3333-3333-3333-333333333333

// ─── POST /chat/create ────────────────────────────────────────────────────────
app.post("/chat/create", (req: Request, res: Response) => {
  const { userAId, userBId } = req.body as { userAId: string; userBId: string };

  if (!userAId || !userBId) return err(res, 400, "userAId and userBId are required");
  if (userAId === userBId) return err(res, 400, "Cannot create a chat with yourself");
  if (!db.userExists(userAId) || !db.userExists(userBId)) return err(res, 404, "One or both users not found");

  const existing = db.findDirectChat(userAId, userBId);
  if (existing) return res.json({ chatId: existing });

  const chat = db.createChat("direct");
  db.addMember(chat.id, userAId);
  db.addMember(chat.id, userBId);

  res.status(201).json({ chatId: chat.id });
});

// ─── POST /chat/group/create ──────────────────────────────────────────────────
app.post("/chat/group/create", (req: Request, res: Response) => {
  const { name, memberIds, creatorId } = req.body as { name: string; memberIds: string[]; creatorId: string };

  if (!name) return err(res, 400, "name is required");
  if (!Array.isArray(memberIds) || memberIds.length < 2) return err(res, 400, "memberIds must have at least 2 users");
  if (!creatorId) return err(res, 400, "creatorId is required");

  const allIds = Array.from(new Set([creatorId, ...memberIds]));
  for (const id of allIds) {
    if (!db.userExists(id)) return err(res, 404, `User not found: ${id}`);
  }

  const chat = db.createChat("group", name);
  allIds.forEach((uid) => db.addMember(chat.id, uid, uid === creatorId ? "admin" : "member"));

  res.status(201).json({ chatId: chat.id });
});

// ─── POST /chat/:chatId/message/send ─────────────────────────────────────────
app.post("/chat/:chatId/message/send", (req: Request, res: Response) => {
  const { chatId } = req.params;
  const { senderId, text } = req.body as { senderId: string; text: string };

  if (!senderId || !text?.trim()) return err(res, 400, "senderId and text are required");
  if (!db.isMember(chatId, senderId)) return err(res, 403, "User is not a member of this chat");

  const messageId = fs.sendMessage(chatId, senderId, text.trim());
  res.status(201).json({ messageId });
});

// ─── GET /chat/:chatId/messages ───────────────────────────────────────────────
app.get("/chat/:chatId/messages", (req: Request, res: Response) => {
  const { chatId } = req.params;
  const limit = Math.min(parseInt(String(req.query.limit ?? "50")), 100);

  const msgs = fs.getMessageList(chatId, limit);
  res.json({ messages: msgs });
});

// ─── POST /chat/:chatId/message/:messageId/read ───────────────────────────────
app.post("/chat/:chatId/message/:messageId/read", (req: Request, res: Response) => {
  const { chatId, messageId } = req.params;
  const { userId } = req.body as { userId: string };

  if (!userId) return err(res, 400, "userId is required");
  if (!db.isMember(chatId, userId)) return err(res, 403, "User is not a member of this chat");
  if (!fs.getMessage(chatId, messageId)) return err(res, 404, "Message not found");

  fs.markRead(chatId, messageId, userId);
  res.json({ success: true });
});

// ─── POST /chat/:chatId/lastseen ──────────────────────────────────────────────
app.post("/chat/:chatId/lastseen", (req: Request, res: Response) => {
  const { chatId } = req.params;
  const { userId, messageId } = req.body as { userId: string; messageId: string };

  if (!userId || !messageId) return err(res, 400, "userId and messageId are required");
  if (!db.isMember(chatId, userId)) return err(res, 403, "User is not a member of this chat");
  if (!fs.getMessage(chatId, messageId)) return err(res, 404, "Message not found");

  fs.setLastSeen(chatId, userId, messageId);
  res.json({ success: true });
});

// ─── GET /user/:userId/chats ─────────────────────────────────────────────────
app.get("/user/:userId/chats", (req: Request, res: Response) => {
  const { userId } = req.params;
  if (!db.userExists(userId)) return err(res, 404, "User not found");

  const chats = db.getChatsForUser(userId);
  res.json({ chats });
});

// ─── PATCH /chat/:chatId/message/:messageId (edit) ───────────────────────────
app.patch("/chat/:chatId/message/:messageId", (req: Request, res: Response) => {
  const { chatId, messageId } = req.params;
  const { userId, text } = req.body as { userId: string; text: string };

  if (!userId || !text?.trim()) return err(res, 400, "userId and text are required");

  const msg = fs.getMessage(chatId, messageId);
  if (!msg) return err(res, 404, "Message not found");
  if (msg.sender_id !== userId) return err(res, 403, "Only the sender can edit this message");
  if (msg.deleted) return err(res, 400, "Cannot edit a deleted message");

  fs.editMsg(chatId, messageId, text.trim());
  res.json({ success: true });
});

// ─── DELETE /chat/:chatId/message/:messageId ──────────────────────────────────
app.delete("/chat/:chatId/message/:messageId", (req: Request, res: Response) => {
  const { chatId, messageId } = req.params;
  const { userId } = req.body as { userId: string };

  if (!userId) return err(res, 400, "userId is required");

  const msg = fs.getMessage(chatId, messageId);
  if (!msg) return err(res, 404, "Message not found");
  if (msg.sender_id !== userId) return err(res, 403, "Only the sender can delete this message");

  fs.deleteMsg(chatId, messageId);
  res.json({ success: true });
});

// ─── Error handler ────────────────────────────────────────────────────────────
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error(err);
  res.status(500).json({ error: "Internal server error" });
});

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`\n🚀  Mock server running at http://localhost:${PORT}`);
  console.log(`\nSeeded users (use these IDs in requests):`);
  console.log(`  alice : 11111111-1111-1111-1111-111111111111`);
  console.log(`  bob   : 22222222-2222-2222-2222-222222222222`);
  console.log(`  carol : 33333333-3333-3333-3333-333333333333`);
  console.log(`\nEndpoints:`);
  console.log(`  GET  /health`);
  console.log(`  POST /chat/create`);
  console.log(`  POST /chat/group/create`);
  console.log(`  POST /chat/:chatId/message/send`);
  console.log(`  GET  /chat/:chatId/messages?limit=50`);
  console.log(`  POST /chat/:chatId/message/:messageId/read`);
  console.log(`  POST /chat/:chatId/lastseen`);
  console.log(`  GET  /user/:userId/chats`);
  console.log(`  PATCH  /chat/:chatId/message/:messageId`);
  console.log(`  DELETE /chat/:chatId/message/:messageId\n`);
});
