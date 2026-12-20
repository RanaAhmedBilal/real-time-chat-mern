const AUTH_TOKEN_KEY = "talkative.authToken";

export function saveAuthToken(token, rememberMe = false) {
  const destination = rememberMe ? window.localStorage : window.sessionStorage;
  const otherStorage = rememberMe ? window.sessionStorage : window.localStorage;

  destination.setItem(AUTH_TOKEN_KEY, token);
  otherStorage.removeItem(AUTH_TOKEN_KEY);
}

export function getAuthToken() {
  return (
    window.sessionStorage.getItem(AUTH_TOKEN_KEY) ||
    window.localStorage.getItem(AUTH_TOKEN_KEY)
  );
}

export function clearAuthToken() {
  window.sessionStorage.removeItem(AUTH_TOKEN_KEY);
  window.localStorage.removeItem(AUTH_TOKEN_KEY);
}
