export function getApiErrorMessage(error, { unauthorizedMessage } = {}) {
  const response = error?.response;

  if (response?.status === 401) {
    return unauthorizedMessage || 'Please sign in to access your chats.';
  }

  if (response?.status === 403) {
    return "You don't have permission to perform this action.";
  }

  const responseMessage = response?.data?.message;
  if (typeof responseMessage === 'string' && responseMessage.trim()) {
    return responseMessage;
  }

  if (
    typeof response?.data === 'string' &&
    /^\s*<(?:!doctype\s+html|html\b)/i.test(response.data)
  ) {
    return 'The server returned a web page instead of API data. Check the API URL and proxy configuration.';
  }

  if (response) {
    return 'The request could not be completed. Please try again.';
  }

  if (error?.request) {
    return 'Unable to reach the server. Check your connection and try again.';
  }

  return 'An unexpected error occurred. Please try again.';
}
