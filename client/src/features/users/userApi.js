import apiClient from "../../lib/apiClient";

export async function getCurrentUser() {
  const { data } = await apiClient.get("/api/user/profile");
  return data;
}

export async function getUsers(search = "") {
  const { data } = await apiClient.get("/api/user", {
    params: search ? { search } : undefined,
  });
  if (!Array.isArray(data)) {
    throw new Error("The server returned an invalid user search response.");
  }
  return data;
}

export async function getUserById(userId) {
  const { data } = await apiClient.get(
    `/api/user/${encodeURIComponent(userId)}`,
  );
  return data;
}
