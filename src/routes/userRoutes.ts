import { Router, Request, Response, NextFunction } from "express";
import { param } from "express-validator";
import { validate } from "../middleware/validate";
import { getUserChats } from "../services/chatService";

const router = Router();

// ─── GET /user/:userId/chats ─────────────────────────────────────────────────
router.get(
  "/:userId/chats",
  [
    param("userId")
      .matches(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i)
      .withMessage("userId must be a valid UUID"),
    validate,
  ],
  async (req: Request<{ userId: string }>, res: Response, next: NextFunction) => {
    try {
      const { userId } = req.params;
      const chats = await getUserChats(userId);
      res.json({ chats });
    } catch (err) { next(err); }
  }
);

export default router;
