import express from "express";
import {
  allMessages,
  markChatMessagesRead,
  sendMessage,
  unreadMessages,
} from "../controllers/messageControllers.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/unread", protect, unreadMessages);
router.patch("/:chatId/read", protect, markChatMessagesRead);
router.route("/:chatId").get(protect, allMessages);
router.route("/").post(protect, sendMessage);

export default router;