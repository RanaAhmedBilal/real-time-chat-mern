import asyncHandler from "express-async-handler";
import Message from "../models/messageModel.js";
import Chat from "../models/chatModel.js";
import mongoose from "mongoose";
import socketService from "../socketService.js";

//@description     Get all Messages
//@route           GET /api/Message/:chatId
//@access          Protected
export const allMessages = asyncHandler(async (req, res) => {
  if (!mongoose.isObjectIdOrHexString(req.params.chatId)) {
    res.status(400);
    throw new Error("Invalid chat ID.");
  }

  const chat = await Chat.findOne({
    _id: req.params.chatId,
    users: req.user._id,
  });
  if (!chat) {
    res.status(404);
    throw new Error("Chat not found");
  }

  const messages = await Message.find({ chat: req.params.chatId })
    .populate("sender", "name pic email")
    .populate("chat")
    .sort({ createdAt: 1 });
  res.json(messages);
});

//@description     Get unread messages for the current user
//@route           GET /api/messages/unread
//@access          Protected
export const unreadMessages = asyncHandler(async (req, res) => {
  const chats = await Chat.find({ users: req.user._id }).distinct("_id");
  const unreadFilter = {
    chat: { $in: chats },
    sender: { $ne: req.user._id },
    readBy: { $ne: req.user._id },
  };
  const [count, messages] = await Promise.all([
    Message.countDocuments(unreadFilter),
    Message.find(unreadFilter)
      .populate("sender", "name pic")
      .populate("chat", "chatName isGroupChat")
      .sort({ createdAt: -1 })
      .limit(20)
      .lean(),
  ]);

  res.json({
    count,
    messages: messages.map((message) => ({
      _id: message._id.toString(),
      chatId: message.chat?._id?.toString(),
      senderName: message.sender?.name || "Someone",
      content: message.content,
      createdAt: message.createdAt,
    })),
  });
});

//@description     Mark messages in a chat as read by the current user
//@route           PATCH /api/messages/:chatId/read
//@access          Protected
export const markChatMessagesRead = asyncHandler(async (req, res) => {
  const { chatId } = req.params;
  if (!mongoose.isObjectIdOrHexString(chatId)) {
    res.status(400);
    throw new Error("Invalid chat ID.");
  }

  const chat = await Chat.findOne({ _id: chatId, users: req.user._id }).select(
    "_id",
  );
  if (!chat) {
    res.status(404);
    throw new Error("Chat not found");
  }

  const result = await Message.updateMany(
    {
      chat: chat._id,
      sender: { $ne: req.user._id },
      readBy: { $ne: req.user._id },
    },
    { $addToSet: { readBy: req.user._id } },
  );

  res.json({ modifiedCount: result.modifiedCount });
});

//@description     Create New Message
//@route           POST /api/Message/
//@access          Protected
export const sendMessage = asyncHandler(async (req, res) => {
  const content =
    typeof req.body.content === "string" ? req.body.content.trim() : "";
  const { chatId } = req.body;

  if (!content || !mongoose.isObjectIdOrHexString(chatId)) {
    res.status(400);
    throw new Error("A message and valid chat ID are required.");
  }

  const chat = await Chat.findOne({ _id: chatId, users: req.user._id });
  if (!chat) {
    res.status(404);
    throw new Error("Chat not found");
  }

  const createdMessage = await Message.create({
    sender: req.user._id,
    content,
    chat: chat._id,
    readBy: [req.user._id],
  });

  const message = await Message.findById(createdMessage._id)
    .populate("sender", "name pic email")
    .populate({
      path: "chat",
      populate: { path: "users", select: "name pic email" },
    });

  await Chat.findByIdAndUpdate(chat._id, {
    latestMessage: createdMessage._id,
  });

  socketService.emitToChat(chat._id.toString(), "message received", message);
  res.json(message);
});