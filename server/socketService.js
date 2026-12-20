import { Server } from "socket.io";
import { createAdapter } from "@socket.io/redis-adapter";
import Redis from "ioredis";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import Chat from "./models/chatModel.js";
import Message from "./models/messageModel.js";
import User from "./models/userModel.js";

class SocketService {
  constructor() {
    this.io = null;
  }

  init(httpServer, corsOrigin = process.env.CLIENT_URL || "http://localhost:3000") {
    const allowedOrigins = corsOrigin
      .split(",")
      .map((origin) => origin.trim())
      .filter(Boolean);

    const isAllowedOrigin = (origin) => {
      if (!origin) return true;
      if (allowedOrigins.includes(origin)) return true;

      if (process.env.NODE_ENV !== "production") {
        return /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
      }

      return false;
    };

    this.io = new Server(httpServer, {
      pingTimeout: 60000,
      cors: {
        origin: (origin, callback) => {
          if (isAllowedOrigin(origin)) {
            callback(null, true);
          } else {
            callback(new Error("Origin not allowed by CORS"));
          }
        },
        credentials: true,
      },
    });

    if (process.env.REDIS_URL) {
      const pubClient = new Redis(process.env.REDIS_URL);
      const subClient = pubClient.duplicate();

      this.io.adapter(createAdapter(pubClient, subClient));
      console.log("Socket.IO Redis adapter enabled");
    }

    this.io.use(async (socket, next) => {
      try {
        const authorization =
          socket.handshake.auth?.token ||
          socket.handshake.headers?.authorization;
        const token =
          typeof authorization === "string" && authorization.startsWith("Bearer ")
            ? authorization.slice(7)
            : authorization;

        if (!token) {
          throw new Error("Authentication required");
        }

        const secret = process.env.JWT_SECRET;
        if (!secret) {
          throw new Error("JWT_SECRET is missing");
        }

        const decoded = jwt.verify(token, secret);
        const user = await User.findById(decoded.id).select("_id");
        if (!user) {
          throw new Error("User not found");
        }

        socket.userId = user._id.toString();
        next();
      } catch (error) {
        next(new Error(error.message || "Socket authentication failed"));
      }
    });

    this.registerEvents();
    return this.io;
  }

  registerEvents() {
    this.io.on("connection", (socket) => {
      console.log(`Connected to socket.io: ${socket.id}`);

      socket.on("setup", async (ack) => {
        try {
          await socket.join(socket.userId);
          const chats = await Chat.find({ users: socket.userId }).select("_id");
          await Promise.all(chats.map((chat) => socket.join(chat._id.toString())));
          socket.emit("connected");
          if (typeof ack === "function") ack({ status: "ok" });
        } catch (error) {
          if (typeof ack === "function") {
            ack({ status: "error", message: error.message });
          }
        }
      });

      socket.on("join chat", async (room, ack) => {
        try {
          if (!mongoose.isObjectIdOrHexString(room)) {
            throw new Error("Invalid chat ID");
          }

          const chat = await Chat.findOne({
            _id: room,
            users: socket.userId,
          }).select("_id");
          if (!chat) {
            throw new Error("Chat not found");
          }

          await socket.join(chat._id.toString());
          if (typeof ack === "function") ack({ status: "ok" });
        } catch (error) {
          if (typeof ack === "function") {
            ack({ status: "error", message: error.message });
          }
        }
      });

      socket.on("typing", async (room, ack) => {
        try {
          const chat = await this.getMemberChat(room, socket.userId);
          this.emitTypingToChat(chat, socket.userId, "typing");
          if (typeof ack === "function") ack({ status: "ok" });
        } catch (error) {
          if (typeof ack === "function") {
            ack({ status: "error", message: error.message });
          }
        }
      });

      socket.on("stop typing", async (room, ack) => {
        try {
          const chat = await this.getMemberChat(room, socket.userId);
          this.emitTypingToChat(chat, socket.userId, "stop typing");
          if (typeof ack === "function") ack({ status: "ok" });
        } catch (error) {
          if (typeof ack === "function") {
            ack({ status: "error", message: error.message });
          }
        }
      });

      socket.on("new message", async (payload, ack) => {
        try {
          const messageId = payload?._id;
          if (!mongoose.isObjectIdOrHexString(messageId)) {
            throw new Error("Invalid message ID");
          }

          const message = await Message.findOne({
            _id: messageId,
            sender: socket.userId,
          }).populate("sender", "name pic email").populate({
            path: "chat",
            populate: { path: "users", select: "_id name pic email" },
          });

          if (!message) {
            throw new Error("Message not found");
          }

          const chat = await Chat.findOne({
            _id: message.chat._id,
            users: socket.userId,
          }).select("_id");
          if (!chat) {
            throw new Error("Chat not found");
          }

          this.emitToChat(chat._id.toString(), "message received", message);
          if (typeof ack === "function") ack({ status: "ok" });
        } catch (error) {
          if (typeof ack === "function") {
            ack({ status: "error", message: error.message });
          }
        }
      });

      socket.on("disconnect", () =>
        console.log(`USER DISCONNECTED: ${socket.id}`),
      );
    });
  }

  async getMemberChat(room, userId) {
    if (!mongoose.isObjectIdOrHexString(room)) {
      throw new Error("Invalid chat ID");
    }

    const chat = await Chat.findOne({ _id: room, users: userId }).select(
      "_id users",
    );
    if (!chat) {
      throw new Error("Chat not found");
    }
    return chat;
  }

  emitTypingToChat(chat, senderId, event) {
    const payload = {
      chatId: chat._id.toString(),
      userId: senderId,
    };

    chat.users.forEach((userId) => {
      const recipientId = userId.toString();
      if (recipientId !== senderId) {
        this.io.to(recipientId).emit(event, payload);
      }
    });
  }

  emitToRoom(room, event, data) {
    if (!this.io) {
      throw new Error("Socket.io not initialized!");
    }
    this.io.in(room).emit(event, data);
  }

  emitToChat(chatId, event, data) {
    this.emitToRoom(chatId, event, data);
  }
}

export default new SocketService();