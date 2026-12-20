import { createSlice } from "@reduxjs/toolkit";
import { clearAuthToken, getAuthToken } from "../../utils/authToken";

const authSlice = createSlice({
  name: "auth",
  initialState: {
    token: getAuthToken(),
    user: null,
  },
  reducers: {
    setCredentials: (state, action) => {
      state.token = action.payload.token;
      state.user = action.payload.user;
    },
    clearCredentials: (state) => {
      state.token = null;
      state.user = null;
    },
  },
});

export const setCredentials = authSlice.actions.setCredentials;
export const logOut = () => (dispatch) => {
  clearAuthToken();
  dispatch(authSlice.actions.clearCredentials());
};
export const selectAuthToken = (state) => state.auth.token;
export const selectCurrentUser = (state) => state.auth.user;

export default authSlice.reducer;
