import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useDispatch } from "react-redux";
import { loginUser, registerUser } from "./authApi";
import { setCredentials } from "./authSlice";
import { saveAuthToken } from "../../utils/authToken";

const useSaveCredentials = () => {
  const dispatch = useDispatch();
  const queryClient = useQueryClient();

  return (data, rememberMe = false) => {
    const { token, ...user } = data;
    saveAuthToken(token, rememberMe);
    dispatch(setCredentials({ token, user }));
    queryClient.removeQueries({ queryKey: ["chats"] });
    queryClient.removeQueries({ queryKey: ["users"] });
  };
};

export function useLoginMutation() {
  const saveCredentials = useSaveCredentials();

  return useMutation({
    mutationFn: loginUser,
    onSuccess: (data, variables) => {
      saveCredentials(data, variables.rememberMe);
    },
  });
}

export function useRegisterMutation() {
  const saveCredentials = useSaveCredentials();

  return useMutation({
    mutationFn: registerUser,
    onSuccess: (data) => {
      saveCredentials(data);
    },
  });
}
