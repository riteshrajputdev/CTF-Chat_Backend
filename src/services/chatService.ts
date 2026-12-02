import { Op } from "sequelize";
import { sequelize } from "../config/sequelize";
import { Chat } from "../models/Chat";
import { ChatMember } from "../models/ChatMember";
import { User } from "../models/User";
import { AppError } from "../middleware/errorHandler";
import type { ChatWithMembers } from "../types";

export async function findOrCreateDirectChat(userAId: string, userBId: string): Promise<string> {
  if (userAId === userBId) {
    throw new AppError(400, "Cannot create a chat with yourself");
  }

  const userCount = await User.count({ where: { id: { [Op.in]: [userAId, userBId] } } });
  if (userCount < 2) {
    throw new AppError(404, "One or both users not found");
  }

  const membershipsA = await ChatMember.findAll({ where: { user_id: userAId }, attributes: ["chat_id"] });
  const chatIdsA = membershipsA.map((m) => m.chat_id);

  if (chatIdsA.length > 0) {
    const shared = await ChatMember.findOne({
      where: { user_id: userBId, chat_id: { [Op.in]: chatIdsA } },
      include: [{ model: Chat, where: { type: "direct" }, required: true }],
    });
    if (shared) return shared.chat_id;
  }

  try {
    const result = await sequelize.transaction(async (t) => {
      const chat = await Chat.create({ type: "direct" }, { transaction: t });
      await ChatMember.bulkCreate(
        [
          { chat_id: chat.id, user_id: userAId, role: "member" },
          { chat_id: chat.id, user_id: userBId, role: "member" },
        ],
        { transaction: t }
      );
      return chat;
    });
    return result.id;
  } catch (err: any) {
    if (err.name === "SequelizeUniqueConstraintError") {
      const membershipsA = await ChatMember.findAll({ where: { user_id: userAId }, attributes: ["chat_id"] });
      const chatIdsA = membershipsA.map((m) => m.chat_id);
      const shared = await ChatMember.findOne({
        where: { user_id: userBId, chat_id: { [Op.in]: chatIdsA } },
        include: [{ model: Chat, where: { type: "direct" }, required: true }],
      });
      if (shared) return shared.chat_id;
    }
    throw err;
  }
}

export async function createGroupChat(name: string, memberIds: string[], creatorId: string): Promise<string> {
  if (memberIds.length < 2) {
    throw new AppError(400, "A group chat needs at least 2 members");
  }

  const allIds = Array.from(new Set([creatorId, ...memberIds]));

  const userCount = await User.count({ where: { id: { [Op.in]: allIds } } });
  if (userCount < allIds.length) {
    throw new AppError(404, "One or more users not found");
  }

  const result = await sequelize.transaction(async (t) => {
    const chat = await Chat.create({ type: "group", name }, { transaction: t });
    const memberRows = allIds.map((uid) => ({
      chat_id: chat.id,
      user_id: uid,
      role: uid === creatorId ? ("admin" as const) : ("member" as const),
    }));
    await ChatMember.bulkCreate(memberRows, { transaction: t });
    return chat;
  });

  return result.id;
}

export async function getUserChats(userId: string): Promise<ChatWithMembers[]> {
  const userExists = await User.findByPk(userId);
  if (!userExists) throw new AppError(404, "User not found");

  const memberships = await ChatMember.findAll({
    where: { user_id: userId },
    attributes: ["chat_id"],
  });

  const chatIds = memberships.map((m) => m.chat_id);
  if (chatIds.length === 0) return [];

  const chats = await Chat.findAll({
    where: { id: { [Op.in]: chatIds } },
    include: [{ model: ChatMember, attributes: ["user_id"] }],
    order: [["created_at", "DESC"]],
  });

  return chats.map((chat) => ({
    id: chat.id,
    type: chat.type,
    name: chat.name ?? undefined,
    created_at: chat.created_at,
    members: chat.members.map((m) => m.user_id),
  }));
}

export async function assertChatMember(chatId: string, userId: string): Promise<void> {
  const member = await ChatMember.findOne({ where: { chat_id: chatId, user_id: userId } });
  if (!member) throw new AppError(403, "User is not a member of this chat");
}

export async function getChatById(chatId: string): Promise<Chat> {
  const chat = await Chat.findByPk(chatId);
  if (!chat) throw new AppError(404, "Chat not found");
  return chat;
}
