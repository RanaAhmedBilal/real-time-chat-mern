import "dotenv/config";

import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import connectDB from "./config/db.js";
import Chat from "./models/chatModel.js";
import Message from "./models/messageModel.js";
import User from "./models/userModel.js";

const seedPassword = process.env.SEED_USER_PASSWORD || "password123";

const seedUsers = [
  { name: "Alex Johnson", email: "alex@example.test", isAdmin: true },
  { name: "Sam Rivera", email: "sam@example.test" },
  { name: "Taylor Kim", email: "taylor@example.test" },
];

const chatIds = {
  direct: new mongoose.Types.ObjectId("000000000000000000000101"),
  group: new mongoose.Types.ObjectId("000000000000000000000102"),
};

const messageIds = {
  directFirst: new mongoose.Types.ObjectId("000000000000000000000201"),
  directLatest: new mongoose.Types.ObjectId("000000000000000000000202"),
  groupFirst: new mongoose.Types.ObjectId("000000000000000000000203"),
  groupLatest: new mongoose.Types.ObjectId("000000000000000000000204"),
};

const seedDatabase = async () => {
  await connectDB();

  try {
    const users = {};
    const usersToCreate = [];

    for (const seedUser of seedUsers) {
      const user = await User.findOne({ email: seedUser.email });

      if (!user) {
        usersToCreate.push(seedUser);
      } else {
        users[seedUser.email] = user;
      }
    }

    if (usersToCreate.length > 0) {
      const hashedPassword = await bcrypt.hash(seedPassword, 10);
      const createdUsers = await User.insertMany(
        usersToCreate.map((user) => ({
          ...user,
          password: hashedPassword,
        })),
      );

      for (const user of createdUsers) {
        users[user.email] = user;
      }
    }

    const directChat = await Chat.findOneAndUpdate(
      { _id: chatIds.direct },
      {
        $setOnInsert: {
          chatName: "Sam Rivera",
          isGroupChat: false,
          users: [users["alex@example.test"]._id, users["sam@example.test"]._id],
          latestMessage: messageIds.directLatest,
        },
      },
      { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
    );

    const groupChat = await Chat.findOneAndUpdate(
      { _id: chatIds.group },
      {
        $setOnInsert: {
          chatName: "Weekend Plans",
          isGroupChat: true,
          users: [
            users["alex@example.test"]._id,
            users["sam@example.test"]._id,
            users["taylor@example.test"]._id,
          ],
          groupAdmin: users["alex@example.test"]._id,
          latestMessage: messageIds.groupLatest,
        },
      },
      { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
    );

    const messages = [
      {
        _id: messageIds.directFirst,
        sender: users["alex@example.test"]._id,
        content: "Hey Sam, want to catch up later?",
        chat: directChat._id,
        readBy: [users["alex@example.test"]._id],
      },
      {
        _id: messageIds.directLatest,
        sender: users["sam@example.test"]._id,
        content: "Sure, let's meet at 6.",
        chat: directChat._id,
        readBy: [
          users["alex@example.test"]._id,
          users["sam@example.test"]._id,
        ],
      },
      {
        _id: messageIds.groupFirst,
        sender: users["taylor@example.test"]._id,
        content: "What should we bring?",
        chat: groupChat._id,
        readBy: [users["taylor@example.test"]._id],
      },
      {
        _id: messageIds.groupLatest,
        sender: users["alex@example.test"]._id,
        content: "I'll bring snacks.",
        chat: groupChat._id,
        readBy: [
          users["alex@example.test"]._id,
          users["sam@example.test"]._id,
          users["taylor@example.test"]._id,
        ],
      },
    ];

    for (const message of messages) {
      await Message.updateOne(
        { _id: message._id },
        { $setOnInsert: message },
        { upsert: true },
      );
    }

    console.log(
      `Seed complete. Created ${usersToCreate.length} users; seed chats and messages are ready.`,
    );
  } finally {
    await mongoose.disconnect();
  }
};

seedDatabase().catch((error) => {
  console.error("Seeding failed:", error);
  process.exitCode = 1;
});
