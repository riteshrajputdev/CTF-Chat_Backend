export interface User {
  id: string;
  username: string;
  email: string;
  created_at: Date;
}

export interface Chat {
  id: string;
  type: "direct" | "group";
  name?: string;
  created_at: Date;
}

export interface ChatMember {
  chat_id: string;
  user_id: string;
  joined_at: Date;
  role: "member" | "admin";
}

export interface ChatWithMembers extends Chat {
  members: string[];
}

// Firestore document types
export interface FirestoreMessage {
  id: string;
  chat_id: string;
  sender_id: string;
  text: string;
  edited: boolean;
  deleted: boolean;
  created_at: FirebaseFirestore.Timestamp;
  updated_at: FirebaseFirestore.Timestamp;
}

export interface FirestoreReadReceipt {
  user_id: string;
  message_id: string;
  read_at: FirebaseFirestore.Timestamp;
}

export interface FirestoreChatMeta {
  chat_id: string;
  last_seen: Record<string, string>; // userId -> messageId
}

// Request body types
export interface CreateChatBody {
  userAId: string;
  userBId: string;
}

export interface SendMessageBody {
  senderId: string;
  text: string;
}

export interface MarkReadBody {
  userId: string;
}

export interface LastSeenBody {
  userId: string;
  messageId: string;
}

export interface CreateGroupBody {
  name: string;
  memberIds: string[];
  creatorId: string;
}

export interface EditMessageBody {
  text: string;
  userId: string;
}
