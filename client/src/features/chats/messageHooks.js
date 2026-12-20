import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSelector } from "react-redux";
import { selectAuthToken } from "../auth/authSlice";
import {
  getMessages,
  getUnreadMessages,
  markChatMessagesRead,
  sendMessage,
} from "./messageApi";

export const unreadMessageCountQueryKey = ["unread-message-count"];

export function useSendMessageMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: sendMessage,
    onSuccess: async (_message, { chatId }) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["messages", chatId] }),
        queryClient.invalidateQueries({ queryKey: ["chats"] }),
      ]);
    },
  });
}

export function useMessagesQuery(chatId) {
  const token = useSelector(selectAuthToken);
  const normalizedChatId = typeof chatId === "string" ? chatId.trim() : "";

  return useQuery({
    queryKey: ["messages", normalizedChatId],
    queryFn: () => getMessages(normalizedChatId),
    enabled: Boolean(token && normalizedChatId),
  });
}

export function useUnreadMessageCountQuery() {
  const token = useSelector(selectAuthToken);

  return useQuery({
    queryKey: unreadMessageCountQueryKey,
    queryFn: getUnreadMessages,
    enabled: Boolean(token),
  });
}

export function useMarkChatMessagesReadMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: markChatMessagesRead,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: unreadMessageCountQueryKey }),
  });
}
