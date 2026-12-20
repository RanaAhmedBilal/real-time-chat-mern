import apiClient from "../../lib/apiClient";

export async function getMessages(chatId) {
  const { data } = await apiClient.get(
    `/api/messages/${encodeURIComponent(chatId)}`,
  );
  if (!Array.isArray(data)) {
    throw new Error("The server returned an invalid messages response.");
  }
  return data;
}

export async function sendMessage({ chatId, content }) {
  const { data } = await apiClient.post("/api/messages", { chatId, content });
  if (!data || typeof data._id !== "string") {
    throw new Error("The server returned an invalid message response.");
  }
  return data;
}

export async function getUnreadMessages() {
  const { data } = await apiClient.get("/api/messages/unread");
  if (
    !data ||
    !Number.isInteger(data.count) ||
    data.count < 0 ||
    !Array.isArray(data.messages)
  ) {
    throw new Error("The server returned an invalid unread messages response.");
  }
  return data;
}

export async function markChatMessagesRead(chatId) {
  const { data } = await apiClient.patch(
    `/api/messages/${encodeURIComponent(chatId)}/read`,
  );
  if (!data || !Number.isInteger(data.modifiedCount)) {
    throw new Error("The server returned an invalid mark-as-read response.");
  }
  return data;
}
