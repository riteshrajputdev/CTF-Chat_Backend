# Chat Backend

A chat backend built with **Node.js + TypeScript**, **PostgreSQL** (users & chats), and **Firebase Firestore** (messages & read receipts).

---

## Tech Stack

- Node.js + TypeScript (strict)
- PostgreSQL — users, chats, chat members
- **Sequelize ORM** (`sequelize-typescript`) — models, transactions, associations
- Firebase Firestore — messages, read receipts, last-seen tracking
- Express.js

---

## Project Structure

```
src/
├── config/
│   ├── database.ts      # PostgreSQL raw pool (legacy/migrations)
│   ├── sequelize.ts     # Sequelize ORM instance + sync
│   └── firebase.ts      # Firebase Admin SDK + collection refs
├── models/
│   ├── User.ts          # Sequelize User model
│   ├── Chat.ts          # Sequelize Chat model
│   └── ChatMember.ts    # Sequelize ChatMember join model
├── db/
│   ├── migrate.ts       # Raw SQL schema migration
│   ├── sync.ts          # Sequelize model sync
│   └── seed.ts          # Sample data
├── middleware/
│   ├── errorHandler.ts  # Centralised error handling
│   └── validate.ts      # express-validator middleware
├── routes/
│   ├── chatRoutes.ts    # /chat/* endpoints
│   └── userRoutes.ts    # /user/* endpoints
├── services/
│   ├── chatService.ts   # Sequelize chat/member logic
│   └── messageService.ts# Firestore message logic
├── types/
│   └── index.ts         # Shared TypeScript types
├── app.ts
└── server.ts
```

---

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment

```bash
cp .env.example .env
```

Fill in your PostgreSQL credentials and Firebase service account values.

#### Firebase setup

1. Go to [Firebase Console](https://console.firebase.google.com/) → your project → **Project Settings** → **Service Accounts**.
2. Click **Generate new private key** — this downloads a JSON file.
3. Copy the values from that JSON into your `.env`:

| .env key | JSON field |
|---|---|
| `FIREBASE_PROJECT_ID` | `project_id` |
| `FIREBASE_PRIVATE_KEY_ID` | `private_key_id` |
| `FIREBASE_PRIVATE_KEY` | `private_key` |
| `FIREBASE_CLIENT_EMAIL` | `client_email` |
| `FIREBASE_CLIENT_ID` | `client_id` |
| `FIREBASE_CLIENT_CERT_URL` | `client_x509_cert_url` |

> **Important:** when copying `private_key` into `.env`, keep the quotes and the `\n` escape sequences as-is.

#### PostgreSQL setup

Create a database and user:

```sql
CREATE DATABASE chat_db;
```

Then run the migration:

```bash
npm run db:migrate
```

Optionally seed test users:

```bash
npx ts-node src/db/seed.ts
```

### 3. Run the server

```bash
# Development (auto-restart)
npm run dev

# Production
npm run build && npm start
```

---

## API Reference

### POST `/chat/create`
Create or fetch a direct chat between two users.

**Body**
```json
{ "userAId": "uuid", "userBId": "uuid" }
```
**Response**
```json
{ "chatId": "uuid" }
```

---

### POST `/chat/group/create`
Create a group chat.

**Body**
```json
{
  "name": "Team Chat",
  "memberIds": ["uuid", "uuid"],
  "creatorId": "uuid"
}
```
**Response**
```json
{ "chatId": "uuid" }
```

---

### POST `/chat/:chatId/message/send`
Send a message.

**Body**
```json
{ "senderId": "uuid", "text": "Hello!" }
```
**Response**
```json
{ "messageId": "uuid" }
```

---

### GET `/chat/:chatId/messages?limit=50`
Get messages ordered by newest first.

**Response**
```json
{
  "messages": [
    {
      "id": "uuid",
      "chat_id": "uuid",
      "sender_id": "uuid",
      "text": "Hello!",
      "edited": false,
      "deleted": false,
      "created_at": "...",
      "updated_at": "..."
    }
  ]
}
```

---

### POST `/chat/:chatId/message/:messageId/read`
Mark a message as read.

**Body**
```json
{ "userId": "uuid" }
```

---

### POST `/chat/:chatId/lastseen`
Update last-seen message for a user.

**Body**
```json
{ "userId": "uuid", "messageId": "uuid" }
```

---

### GET `/user/:userId/chats`
List all chats for a user.

**Response**
```json
{
  "chats": [
    {
      "id": "uuid",
      "type": "direct",
      "name": null,
      "created_at": "...",
      "members": ["uuid", "uuid"]
    }
  ]
}
```

---

### PATCH `/chat/:chatId/message/:messageId`
Edit a message (sender only).

**Body**
```json
{ "userId": "uuid", "text": "Updated text" }
```

---

### DELETE `/chat/:chatId/message/:messageId`
Soft-delete a message (sender only).

**Body**
```json
{ "userId": "uuid" }
```

---

## Firestore Structure

```
chats/{chatId}/
  messages/{messageId}
    - id, chat_id, sender_id, text, edited, deleted, created_at, updated_at
    receipts/{userId}
      - user_id, message_id, read_at

chat_meta/{chatId}
  - last_seen: { userId: messageId, ... }
```

---

## PostgreSQL Schema

```sql
users        (id, username, email, created_at)
chats        (id, type, name, created_at)
chat_members (chat_id, user_id, role, joined_at)
```
