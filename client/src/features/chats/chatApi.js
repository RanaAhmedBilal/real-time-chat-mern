import apiClient from "../../lib/apiClient";

function requireChat(data) {
  if (!data || typeof data._id !== "string") {
    throw new Error("The server returned an invalid chat response.");
  }
  return data;
}

export async function accessChat(userId) {
  const { data } = await apiClient.post("/api/chats", { userId });
  return requireChat(data);
}

export async function createGroupChat({ name, userIds }) {
  const { data } = await apiClient.post("/api/chats/group", {
    name,
    users: JSON.stringify(userIds),
  });
  return requireChat(data);
}

export async function renameGroupChat({ chatId, chatName }) {
  const { data } = await apiClient.put("/api/chats/rename", {
    chatId,
    chatName,
  });
  return requireChat(data);
}

export async function addUserToGroup({ chatId, userId }) {
  const { data } = await apiClient.put("/api/chats/groupadd", {
    chatId,
    userId,
  });
  return requireChat(data);
}

export async function removeUserFromGroup({ chatId, userId }) {
  const { data } = await apiClient.put("/api/chats/groupremove", {
    chatId,
    userId,
  });
  return requireChat(data);
}
