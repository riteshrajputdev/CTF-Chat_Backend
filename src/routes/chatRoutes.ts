import { Router, Request, Response, NextFunction } from "express";
import { body, param, query as queryValidator } from "express-validator";
import { validate } from "../middleware/validate";
import {
  findOrCreateDirectChat,
  createGroupChat,
  assertChatMember,
} from "../services/chatService";
import {
  sendMessage,
  getMessages,
  markMessageRead,
  updateLastSeen,
  editMessage,
  deleteMessage,
} from "../services/messageService";
import type {
  CreateChatBody,
  SendMessageBody,
  MarkReadBody,
  LastSeenBody,
  CreateGroupBody,
  EditMessageBody,
} from "../types";

const router = Router();

const isUUID = (field: ReturnType<typeof body | typeof param>) =>
  field.matches(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);

// ─── POST /chat/create ────────────────────────────────────────────────────────
router.post(
  "/create",
  [
    isUUID(body("userAId")).withMessage("userAId must be a valid UUID"),
    isUUID(body("userBId")).withMessage("userBId must be a valid UUID"),
    validate,
  ],
  async (req: Request<object, object, CreateChatBody>, res: Response, next: NextFunction) => {
    try {
      const { userAId, userBId } = req.body;
      const chatId = await findOrCreateDirectChat(userAId, userBId);
      res.status(200).json({ chatId });
    } catch (err) { next(err); }
  }
);

// ─── POST /chat/group/create ──────────────────────────────────────────────────
router.post(
  "/group/create",
  [
    body("name").isString().trim().notEmpty().withMessage("name is required"),
    body("memberIds").isArray({ min: 2 }).withMessage("memberIds must have at least 2 users"),
    body("memberIds.*").matches(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i).withMessage("Each memberId must be a valid UUID"),
    isUUID(body("creatorId")).withMessage("creatorId must be a valid UUID"),
    validate,
  ],
  async (req: Request<object, object, CreateGroupBody>, res: Response, next: NextFunction) => {
    try {
      const { name, memberIds, creatorId } = req.body;
      const chatId = await createGroupChat(name, memberIds, creatorId);
      res.status(201).json({ chatId });
    } catch (err) { next(err); }
  }
);

// ─── POST /chat/:chatId/message/send ─────────────────────────────────────────
router.post(
  "/:chatId/message/send",
  [
    isUUID(param("chatId")).withMessage("chatId must be a valid UUID"),
    isUUID(body("senderId")).withMessage("senderId must be a valid UUID"),
    body("text").isString().trim().notEmpty().withMessage("text is required"),
    validate,
  ],
  async (req: Request<{ chatId: string }, object, SendMessageBody>, res: Response, next: NextFunction) => {
    try {
      const { chatId } = req.params;
      const { senderId, text } = req.body;
      await assertChatMember(chatId, senderId);
      const messageId = await sendMessage(chatId, senderId, text);
      res.status(201).json({ messageId });
    } catch (err) { next(err); }
  }
);

// ─── GET /chat/:chatId/messages ───────────────────────────────────────────────
router.get(
  "/:chatId/messages",
  [
    isUUID(param("chatId")).withMessage("chatId must be a valid UUID"),
    queryValidator("limit").optional().isInt({ min: 1, max: 100 }).toInt(),
    validate,
  ],
  async (req: Request<{ chatId: string }, object, object, { limit?: number }>, res: Response, next: NextFunction) => {
    try {
      const { chatId } = req.params;
      const limit = req.query.limit ?? 50;
      const messages = await getMessages(chatId, limit);
      res.json({ messages });
    } catch (err) { next(err); }
  }
);

// ─── POST /chat/:chatId/message/:messageId/read ───────────────────────────────
router.post(
  "/:chatId/message/:messageId/read",
  [
    isUUID(param("chatId")).withMessage("chatId must be a valid UUID"),
    isUUID(param("messageId")).withMessage("messageId must be a valid UUID"),
    isUUID(body("userId")).withMessage("userId must be a valid UUID"),
    validate,
  ],
  async (req: Request<{ chatId: string; messageId: string }, object, MarkReadBody>, res: Response, next: NextFunction) => {
    try {
      const { chatId, messageId } = req.params;
      const { userId } = req.body;
      await assertChatMember(chatId, userId);
      await markMessageRead(chatId, messageId, userId);
      res.json({ success: true });
    } catch (err) { next(err); }
  }
);

// ─── POST /chat/:chatId/lastseen ──────────────────────────────────────────────
router.post(
  "/:chatId/lastseen",
  [
    isUUID(param("chatId")).withMessage("chatId must be a valid UUID"),
    isUUID(body("userId")).withMessage("userId must be a valid UUID"),
    isUUID(body("messageId")).withMessage("messageId must be a valid UUID"),
    validate,
  ],
  async (req: Request<{ chatId: string }, object, LastSeenBody>, res: Response, next: NextFunction) => {
    try {
      const { chatId } = req.params;
      const { userId, messageId } = req.body;
      await assertChatMember(chatId, userId);
      await updateLastSeen(chatId, userId, messageId);
      res.json({ success: true });
    } catch (err) { next(err); }
  }
);

// ─── PATCH /chat/:chatId/message/:messageId ───────────────────────────────────
router.patch(
  "/:chatId/message/:messageId",
  [
    isUUID(param("chatId")).withMessage("chatId must be a valid UUID"),
    isUUID(param("messageId")).withMessage("messageId must be a valid UUID"),
    isUUID(body("userId")).withMessage("userId must be a valid UUID"),
    body("text").isString().trim().notEmpty().withMessage("text is required"),
    validate,
  ],
  async (req: Request<{ chatId: string; messageId: string }, object, EditMessageBody>, res: Response, next: NextFunction) => {
    try {
      const { chatId, messageId } = req.params;
      const { userId, text } = req.body;
      await editMessage(chatId, messageId, userId, text);
      res.json({ success: true });
    } catch (err) { next(err); }
  }
);

// ─── DELETE /chat/:chatId/message/:messageId ──────────────────────────────────
router.delete(
  "/:chatId/message/:messageId",
  [
    isUUID(param("chatId")).withMessage("chatId must be a valid UUID"),
    isUUID(param("messageId")).withMessage("messageId must be a valid UUID"),
    isUUID(body("userId")).withMessage("userId must be a valid UUID"),
    validate,
  ],
  async (req: Request<{ chatId: string; messageId: string }, object, { userId: string }>, res: Response, next: NextFunction) => {
    try {
      const { chatId, messageId } = req.params;
      const { userId } = req.body;
      await deleteMessage(chatId, messageId, userId);
      res.json({ success: true });
    } catch (err) { next(err); }
  }
);

export default router;
