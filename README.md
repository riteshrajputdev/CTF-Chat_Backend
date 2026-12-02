# Chat Backend

A REST API for a real-time chat application built with **Node.js**, **TypeScript**, **PostgreSQL** (via Sequelize), and **Firebase Firestore**.

---

## Stack

| Layer | Technology |
|---|---|
| Runtime | Node.js + TypeScript |
| Framework | Express |
| Relational DB | PostgreSQL + Sequelize |
| Message Store | Firebase Firestore |
| Validation | express-validator |

---

## Getting Started

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment
Copy `.env.example` to `.env` and fill in your credentials:
```bash
cp .env.example .env
```

### 3. Sync database schema
```bash
npm run db:sync
```

### 4. Seed test users
```bash
npx ts-node src/db/seed.ts
```

### 5. Start the server
```bash
npm run dev
```

Server runs on `http://localhost:3000`

---

## Seeded Test Users

| Username | UUID |
|---|---|
| alice | `11111111-1111-1111-1111-111111111111` |
| bob | `22222222-2222-2222-2222-222222222222` |
| carol | `33333333-3333-3333-3333-333333333333` |

---

## API Reference

### Health
```
GET /health
```

---

### User

| Method | Endpoint | Description |
|---|---|---|
| GET | `/user/:userId/chats` | Get all chats for a user |

---

### Chat

| Method | Endpoint | Description |
|---|---|---|
| POST | `/chat/create` | Find or create a direct chat |
| POST | `/chat/group/create` | Create a group chat |
| GET | `/chat/:chatId/messages` | Get messages (newest first) |
| POST | `/chat/:chatId/message/send` | Send a message |
| PATCH | `/chat/:chatId/message/:messageId` | Edit a message (sender only) |
| DELETE | `/chat/:chatId/message/:messageId` | Soft delete a message (sender only) |
| POST | `/chat/:chatId/message/:messageId/read` | Mark a message as read |
| POST | `/chat/:chatId/lastseen` | Update last seen pointer |

---

### Example: Create a direct chat
```json
POST /chat/create
{
  "userAId": "11111111-1111-1111-1111-111111111111",
  "userBId": "22222222-2222-2222-2222-222222222222"
}
```

### Example: Send a message
```json
POST /chat/{chatId}/message/send
{
  "senderId": "11111111-1111-1111-1111-111111111111",
  "text": "Hey Bob!"
}
```

---

## Project Structure

```
src/
├── config/        # Database and Firebase setup
├── db/            # Migration, sync, and seed scripts
├── middleware/    # Error handler and request validator
├── models/        # Sequelize models (User, Chat, ChatMember)
├── routes/        # Express route definitions
├── services/      # Business logic (chat and message)
├── types/         # Shared TypeScript interfaces
├── app.ts         # Express app setup
└── server.ts      # Server entry point
```

---

## Environment Variables

| Variable | Description |
|---|---|
| `PORT` | Server port (default: 3000) |
| `DB_HOST` | PostgreSQL host |
| `DB_PORT` | PostgreSQL port |
| `DB_NAME` | Database name |
| `DB_USER` | Database user |
| `DB_PASSWORD` | Database password |
| `FIREBASE_PROJECT_ID` | Firebase project ID |
| `FIREBASE_PRIVATE_KEY` | Firebase private key |
| `FIREBASE_CLIENT_EMAIL` | Firebase client email |
