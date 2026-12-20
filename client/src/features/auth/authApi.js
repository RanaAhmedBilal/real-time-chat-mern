import apiClient from "../../lib/apiClient";

const requireToken = (data) => {
  if (typeof data?.token !== "string" || !data.token) {
    throw new Error("The server returned an invalid authentication response.");
  }
  return data;
};

export async function loginUser({ email, password }) {
  const { data } = await apiClient.post("/api/user/login", { email, password });
  return requireToken(data);
}

export async function registerUser(userData) {
  const { data } = await apiClient.post("/api/user", userData);
  return requireToken(data);
}
