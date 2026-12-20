import { useQuery } from "@tanstack/react-query";
import { useSelector } from "react-redux";
import { selectAuthToken } from "../auth/authSlice";
import { getCurrentUser, getUserById, getUsers } from "./userApi";

export function useCurrentUserQuery() {
  const token = useSelector(selectAuthToken);

  return useQuery({
    queryKey: ["users", "current"],
    queryFn: getCurrentUser,
    enabled: Boolean(token),
  });
}

export function useUsersQuery(search = "", enabled = true) {
  const token = useSelector(selectAuthToken);
  const normalizedSearch = search.trim();

  return useQuery({
    queryKey: ["users", "list", normalizedSearch],
    queryFn: () => getUsers(normalizedSearch),
    enabled: Boolean(token && normalizedSearch && enabled),
  });
}

export function useUserByIdQuery(userId) {
  const token = useSelector(selectAuthToken);
  const normalizedUserId = typeof userId === "string" ? userId.trim() : "";

  return useQuery({
    queryKey: ["users", "detail", normalizedUserId],
    queryFn: () => getUserById(normalizedUserId),
    enabled: Boolean(token && normalizedUserId),
  });
}
