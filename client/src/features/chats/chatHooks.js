import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSelector } from "react-redux";
import apiClient from "../../lib/apiClient";
import { selectAuthToken } from "../auth/authSlice";
import {
  accessChat,
  addUserToGroup,
  createGroupChat,
  removeUserFromGroup,
  renameGroupChat,
} from "./chatApi";

function useGroupChatMutation(mutationFn) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["chats"] });
    },
  });
}

export function useAccessChatMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: accessChat,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["chats"] });
    },
  });
}

export function useCreateGroupChatMutation() {
  return useGroupChatMutation(createGroupChat);
}

export function useRenameGroupChatMutation() {
  return useGroupChatMutation(renameGroupChat);
}

export function useAddUserToGroupMutation() {
  return useGroupChatMutation(addUserToGroup);
}

export function useRemoveUserFromGroupMutation() {
  return useGroupChatMutation(removeUserFromGroup);
}

export function useChatsQuery() {
  const token = useSelector(selectAuthToken);

  return useQuery({
    queryKey: ["chats"],
    queryFn: async () => {
      const { data } = await apiClient.get("/api/chats");
      if (!Array.isArray(data)) {
        throw new Error("The server returned an invalid chats response.");
      }
      return data;
    },
    enabled: Boolean(token),
  });
}
