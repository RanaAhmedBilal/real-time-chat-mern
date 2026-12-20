import { io } from "socket.io-client";

class SocketService {
  constructor() {
    this.socket = null;
    this.token = null;
    this.connection = { status: "offline", error: null };
    this.eventListeners = new Map();
    this.statusListeners = new Set();
  }

  get connected() {
    return Boolean(this.socket?.connected);
  }

  getConnectionState() {
    return this.connection;
  }

  subscribeStatus(listener) {
    this.statusListeners.add(listener);
    listener(this.connection);
    return () => this.statusListeners.delete(listener);
  }

  on(eventName, listener) {
    let listeners = this.eventListeners.get(eventName);
    if (!listeners) {
      listeners = new Set();
      this.eventListeners.set(eventName, listeners);
    }

    if (!listeners.has(listener)) {
      listeners.add(listener);
      this.socket?.on(eventName, listener);
    }

    return () => this.off(eventName, listener);
  }

  off(eventName, listener) {
    const listeners = this.eventListeners.get(eventName);
    if (!listeners?.has(listener)) return;

    listeners.delete(listener);
    this.socket?.off(eventName, listener);
    if (listeners.size === 0) this.eventListeners.delete(eventName);
  }

  connect(token) {
    if (!token) {
      this.disconnect();
      return;
    }
    if (this.token === token && this.socket) return;

    this.disconnect();
    const socketUrl =
      process.env.REACT_APP_SOCKET_URL ||
      (process.env.NODE_ENV === "development"
        ? "http://127.0.0.1:5000"
        : window.location.origin);
    const socket = io(socketUrl, {
      auth: { token },
      autoConnect: false,
    });

    this.socket = socket;
    this.token = token;
    this.updateConnection({ status: "connecting", error: null });

    for (const [eventName, listeners] of this.eventListeners) {
      for (const listener of listeners) {
        socket.on(eventName, listener);
      }
    }

    socket.on("connect", () => {
      if (this.socket !== socket) return;
      this.updateConnection({ status: "connecting", error: null });
      socket.emit("setup", (response) => {
        if (this.socket !== socket) return;
        if (response?.status === "ok") {
          this.updateConnection({ status: "connected", error: null });
        } else {
          this.updateConnection({
            status: "error",
            error: response?.message || "Unable to initialize live chat.",
          });
        }
      });
    });
    socket.on("disconnect", () => {
      if (this.socket === socket) {
        this.updateConnection({ status: "disconnected", error: null });
      }
    });
    socket.on("connect_error", (error) => {
      if (this.socket !== socket) return;
      this.updateConnection({
        status: "error",
        error: error.message || "Unable to connect to live chat.",
      });
    });

    socket.connect();
  }

  disconnect(token) {
    if (token && this.token !== token) return;

    const socket = this.socket;
    this.socket = null;
    this.token = null;
    if (socket) {
      socket.removeAllListeners();
      socket.disconnect();
    }
    this.updateConnection({ status: "offline", error: null });
  }

  joinChat(chatId, acknowledgement) {
    return this.emitWithAck("join chat", chatId, acknowledgement);
  }

  startTyping(chatId, acknowledgement) {
    return this.emitWithAck("typing", chatId, acknowledgement);
  }

  stopTyping(chatId, acknowledgement) {
    return this.emitWithAck("stop typing", chatId, acknowledgement);
  }

  emitWithAck(eventName, payload, acknowledgement) {
    const socket = this.socket;
    if (!socket?.connected) {
      acknowledgement?.({
        status: "error",
        message: "The live chat connection is not active.",
      });
      return false;
    }

    socket.timeout(5000).emit(eventName, payload, (timeoutError, response) => {
      if (typeof acknowledgement !== "function") return;
      if (timeoutError) {
        acknowledgement({
          status: "error",
          message: `The server did not acknowledge the ${eventName} event.`,
        });
        return;
      }
      acknowledgement(response);
    });
    return true;
  }

  emit(eventName, ...args) {
    if (!this.socket?.connected) return false;
    this.socket.emit(eventName, ...args);
    return true;
  }

  updateConnection(connection) {
    this.connection = connection;
    for (const listener of this.statusListeners) {
      listener(connection);
    }
  }
}

const socketService = new SocketService();

export default socketService;
