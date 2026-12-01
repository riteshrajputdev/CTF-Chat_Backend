import { Sequelize } from "sequelize-typescript";
import dotenv from "dotenv";
import { User } from "../models/User";
import { Chat } from "../models/Chat";
import { ChatMember } from "../models/ChatMember";

dotenv.config();

export const sequelize = new Sequelize({
  dialect: "postgres",
  host: process.env.DB_HOST || "localhost",
  port: parseInt(process.env.DB_PORT || "5432"),
  database: process.env.DB_NAME || "chat_db",
  username: process.env.DB_USER || "postgres",
  password: process.env.DB_PASSWORD,
  models: [User, Chat, ChatMember],
  logging: process.env.NODE_ENV === "development" ? console.log : false,
  pool: {
    max: 20,
    min: 0,
    idle: 30000,
    acquire: 2000,
  },
});

export async function connectDB(): Promise<void> {
  await sequelize.authenticate();
  console.log("PostgreSQL connected via Sequelize");
}

export async function syncDB(): Promise<void> {
  // alter: true — adds missing columns without dropping existing data
  await sequelize.sync({ alter: true });
  console.log("Database synced");
}
