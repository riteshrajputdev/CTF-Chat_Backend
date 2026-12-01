import "reflect-metadata";
import express from "express";
import cors from "cors";
import dotenv from "dotenv";

import chatRoutes from "./routes/chatRoutes";
import userRoutes from "./routes/userRoutes";
import { errorHandler } from "./middleware/errorHandler";
import { connectDB } from "./config/sequelize";

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

app.use("/chat", chatRoutes);
app.use("/user", userRoutes);

app.use(errorHandler);

// Connect to PostgreSQL on startup
connectDB().catch((err) => {
  console.error("Failed to connect to PostgreSQL:", err);
  process.exit(1);
});

export default app;
