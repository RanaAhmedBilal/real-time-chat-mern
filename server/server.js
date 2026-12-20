import "dotenv/config";

import express from "express";
import cors from "cors";
import { existsSync } from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { notFound, errorHandler } from "./middleware/errorMiddleware.js";
import connectDB from "./config/db.js";
import socketService from "./socketService.js";

import userRoutes from "./routes/userRoutes.js";
import chatRoutes from "./routes/chatRoutes.js";
import messageRoutes from "./routes/messageRoutes.js";

connectDB();

const app = express();
const port = process.env.PORT || 3000;

const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:3000")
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

app.use(
  cors({
    origin: (origin, callback) => {
      if (isAllowedOrigin(origin)) {
        callback(null, true);
      } else {
        callback(new Error("Origin not allowed by CORS"));
      }
    },
    credentials: true,
  }),
);
app.use(express.json({ limit: "3mb" }));

app.use("/api/user", userRoutes);
app.use("/api/chats", chatRoutes);
app.use("/api/messages", messageRoutes);

app.get("/health", (_request, response) => {
  response.json({ status: "ok" });
});

// --------------------------deployment------------------------------

const serverDirectory = path.dirname(fileURLToPath(import.meta.url));
const buildDirectory = path.join(serverDirectory, "build");
const buildIndexPath = path.join(buildDirectory, "index.html");
const hasFrontendBuild = existsSync(buildIndexPath);

if (process.env.NODE_ENV === "production" || hasFrontendBuild) {
  app.use(express.static(buildDirectory));

  app.get("/{*splat}", (_request, response) => response.sendFile(buildIndexPath));
} else {
  app.get("/", (req, res) => {
    res.send("API is running..");
  });
}

// -------------------------- Centralized Error Handling------------------------------
// Error Handling middlewares
app.use(notFound);
app.use(errorHandler);

// --------------------------Server Connection------------------------------
const server = app.listen(port, () => {
  console.log(`Server listening on port ${port}`);
});

// Initialize Socket.IO cleanly
socketService.init(server);
