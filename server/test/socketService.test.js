import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import jwt from "jsonwebtoken";
import { io as createClient } from "socket.io-client";
import socketService from "../socketService.js";
import Chat from "../models/chatModel.js";
import User from "../models/userModel.js";

test("rejects socket connections without authentication", async () => {
  const server = http.createServer();
  const io = socketService.init(server, "http://localhost:3000");

  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();

  const client = createClient(`http://127.0.0.1:${address.port}`, {
    transports: ["websocket"],
    reconnection: false,
  });

  const error = await new Promise((resolve) => {
    client.on("connect_error", resolve);
  });

  assert.match(error.message, /Authentication required/i);
  client.close();
  await io.close();
  await new Promise((resolve) => server.close(resolve));
});

test("delivers typing and stop-typing events to chat participants", async () => {
  const originalSecret = process.env.JWT_SECRET;
  const originalFindById = User.findById;
  const originalChatFind = Chat.find;
  const originalChatFindOne = Chat.findOne;
  const userIds = [
    "64b000000000000000000001",
    "64b000000000000000000002",
  ];
  const chatId = "64b000000000000000000003";
  const chat = { _id: chatId, users: userIds };
  process.env.JWT_SECRET = "socket-test-secret";
  User.findById = (id) => ({
    select: async () => ({ _id: id }),
  });
  Chat.find = () => ({
    select: async () => [{ _id: chatId }],
  });
  Chat.findOne = ({ _id, users }) => ({
    select: async () =>
      _id === chatId && userIds.includes(String(users)) ? chat : null,
  });

  const server = http.createServer();
  const io = socketService.init(server, "http://localhost:3000");
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  const endpoint = `http://127.0.0.1:${address.port}`;
  const clients = userIds.map((id) =>
    createClient(endpoint, {
      auth: { token: jwt.sign({ id }, process.env.JWT_SECRET) },
      transports: ["websocket"],
      reconnection: false,
    }),
  );

  const waitForEvent = (client, eventName) =>
    new Promise((resolve) => client.once(eventName, resolve));
  const waitForAck = (client, eventName, payload) =>
    new Promise((resolve) => {
      if (payload === undefined) {
        client.emit(eventName, resolve);
      } else {
        client.emit(eventName, payload, resolve);
      }
    });

  try {
    await Promise.all(
      clients.map(
        (client) =>
          new Promise((resolve, reject) => {
            client.once("connect", resolve);
            client.once("connect_error", reject);
          }),
      ),
    );
    const setupResponses = await Promise.all(
      clients.map((client) => waitForAck(client, "setup")),
    );
    assert.deepEqual(setupResponses.map((response) => response.status), [
      "ok",
      "ok",
    ]);

    const typingEvent = waitForEvent(clients[1], "typing");
    const [typingAck, typingPayload] = await Promise.all([
      waitForAck(clients[0], "typing", chatId),
      typingEvent,
    ]);
    assert.equal(typingAck.status, "ok");
    assert.deepEqual(typingPayload, { chatId, userId: userIds[0] });

    const stopTypingEvent = waitForEvent(clients[1], "stop typing");
    const [stopTypingAck, stopTypingPayload] = await Promise.all([
      waitForAck(clients[0], "stop typing", chatId),
      stopTypingEvent,
    ]);
    assert.equal(stopTypingAck.status, "ok");
    assert.deepEqual(stopTypingPayload, { chatId, userId: userIds[0] });
  } finally {
    clients.forEach((client) => client.close());
    await io.close();
    await new Promise((resolve) => server.close(resolve));
    User.findById = originalFindById;
    Chat.find = originalChatFind;
    Chat.findOne = originalChatFindOne;
    if (originalSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = originalSecret;
    }
  }
});
