import { createContext, useContext, useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useSelector } from "react-redux";
import { selectAuthToken } from "../features/auth/authSlice";
import { unreadMessageCountQueryKey } from "../features/chats/messageHooks";
import socketService from "../lib/socketService";

const SocketContext = createContext(null);

function getMessageChatId(message) {
  return typeof message?.chat === "string" ? message.chat : message?.chat?._id;
}

function sortMessages(messages) {
  return [...messages].sort(
    (left, right) =>
      new Date(left.createdAt || 0).getTime() -
      new Date(right.createdAt || 0).getTime(),
  );
}

function applyMessageToCache(queryClient, message) {
  if (typeof message?._id !== "string") return;
  const chatId = getMessageChatId(message);
  if (typeof chatId !== "string") return;

  queryClient.setQueryData(["messages", chatId], (messages) => {
    if (!Array.isArray(messages)) return messages;
    if (messages.some((item) => item._id === message._id)) return messages;
    return sortMessages([...messages, message]);
  });
  queryClient.setQueryData(["chats"], (currentChats) => {
    if (!Array.isArray(currentChats)) return currentChats;
    const chatExists = currentChats.some((chat) => chat._id === chatId);
    if (!chatExists) return currentChats;

    return currentChats
      .map((chat) =>
        chat._id === chatId
          ? {
              ...chat,
              latestMessage: message,
              updatedAt: message.createdAt || chat.updatedAt,
            }
          : chat,
      )
      .sort(
        (left, right) =>
          new Date(right.updatedAt || 0).getTime() -
          new Date(left.updatedAt || 0).getTime(),
      );
  });
  queryClient.invalidateQueries({
    queryKey: ["messages", chatId],
    refetchType: "active",
  });
}

export function SocketProvider({ children }) {
  const token = useSelector(selectAuthToken);
  const queryClient = useQueryClient();
  const [connection, setConnection] = useState(
    socketService.getConnectionState(),
  );

  useEffect(() => {
    const unsubscribeStatus = socketService.subscribeStatus(setConnection);
    const unsubscribeMessages = socketService.on(
      "message received",
      (message) => {
        applyMessageToCache(queryClient, message);
        queryClient.invalidateQueries({
          queryKey: unreadMessageCountQueryKey,
        });
      },
    );

    socketService.connect(token);
    return () => {
      unsubscribeMessages();
      unsubscribeStatus();
      socketService.disconnect(token);
    };
  }, [queryClient, token]);

  return (
    <SocketContext.Provider value={{ ...connection, service: socketService }}>
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error("useSocket must be used within a SocketProvider.");
  }
  return context;
}
