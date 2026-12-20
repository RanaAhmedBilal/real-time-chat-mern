import { Avatar, Box, Button, HStack, Input, Text } from "@chakra-ui/react";
import { useEffect, useRef, useState } from "react";
import {
  useMarkChatMessagesReadMutation,
  useMessagesQuery,
  useSendMessageMutation,
} from "../../features/chats/messageHooks";
import { getApiErrorMessage } from "../../utils/apiError";

const ChatBox = ({
  chat,
  currentUser,
  socketService,
  socketStatus,
  socketError,
  onManageGroup,
  onBackToChats,
}) => {
  const [messageText, setMessageText] = useState("");
  const [typingUserIds, setTypingUserIds] = useState([]);
  const [typingError, setTypingError] = useState(null);
  const typingTimeoutRef = useRef(null);
  const isTypingRef = useRef(false);
  const lastTypingSentAtRef = useRef(0);
  const messagesContainerRef = useRef(null);
  const messagesQuery = useMessagesQuery(chat?._id);
  const markChatReadMutation = useMarkChatMessagesReadMutation();
  const markChatRead = markChatReadMutation.mutate;
  const sendMessageMutation = useSendMessageMutation();
  const otherUser = chat?.users?.find((user) => user._id !== currentUser?._id);
  const chatName = chat?.isGroupChat
    ? chat.chatName
    : otherUser?.name || chat?.chatName || "Chat";
  const typingNames = typingUserIds
    .map(
      (userId) =>
        chat?.users?.find((user) => String(user._id) === String(userId))?.name,
    )
    .filter(Boolean);
  const typingLabel =
    typingNames.length > 1
      ? `${typingNames.join(", ")} are typing...`
      : typingNames.length === 1
        ? `${typingNames[0]} is typing...`
        : typingUserIds.length > 0
          ? "Someone is typing..."
          : "";

  useEffect(() => {
    const messagesContainer = messagesContainerRef.current;
    if (messagesContainer) {
      messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }
  }, [chat?._id, messagesQuery.data]);

  useEffect(() => {
    setMessageText("");
    setTypingError(null);
  }, [chat?._id]);

  useEffect(() => {
    if (chat?._id) {
      markChatRead(chat._id);
    }
  }, [chat?._id, markChatRead]);

  useEffect(() => {
    if (!chat?._id || !socketService || socketStatus !== "connected") {
      return undefined;
    }

    const handleIncomingMessage = (message) => {
      const messageChatId =
        typeof message?.chat === "string" ? message.chat : message?.chat?._id;
      if (
        String(messageChatId) === String(chat._id) &&
        String(message?.sender?._id) !== String(currentUser?._id)
      ) {
        markChatRead(chat._id);
      }
    };

    return socketService.on("message received", handleIncomingMessage);
  }, [
    chat?._id,
    currentUser?._id,
    markChatRead,
    socketService,
    socketStatus,
  ]);

  useEffect(() => {
    setTypingUserIds([]);
    if (!chat?._id || !socketService || socketStatus !== "connected") {
      return undefined;
    }

    const handleTyping = ({ chatId, userId } = {}) => {
      if (
        String(chatId) !== String(chat._id) ||
        String(userId) === String(currentUser?._id) ||
        !userId
      ) {
        return;
      }
      setTypingUserIds((users) =>
        users.includes(userId) ? users : [...users, userId],
      );
    };
    const handleStopTyping = ({ chatId, userId } = {}) => {
      if (String(chatId) !== String(chat._id) || !userId) return;
      setTypingUserIds((users) => users.filter((id) => id !== userId));
    };

    const unsubscribeTyping = socketService.on("typing", handleTyping);
    const unsubscribeStopTyping = socketService.on(
      "stop typing",
      handleStopTyping,
    );
    return () => {
      unsubscribeTyping();
      unsubscribeStopTyping();
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
        typingTimeoutRef.current = null;
      }
      if (isTypingRef.current && socketService.connected) {
        socketService.stopTyping(chat._id);
      }
      isTypingRef.current = false;
      lastTypingSentAtRef.current = 0;
    };
  }, [chat?._id, currentUser?._id, socketService, socketStatus]);

  const handleTypingAck = (response) => {
    if (response?.status === "error") {
      setTypingError(response.message || "Live typing updates failed.");
    } else {
      setTypingError(null);
    }
  };

  const stopTyping = () => {
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = null;
    }
    if (isTypingRef.current && socketService?.connected && chat?._id) {
      socketService.stopTyping(chat._id, handleTypingAck);
    }
    isTypingRef.current = false;
    lastTypingSentAtRef.current = 0;
  };

  const handleMessageChange = (event) => {
    const value = event.target.value;
    setMessageText(value);

    if (!chat || !socketService || socketStatus !== "connected") return;
    if (!value.trim()) {
      stopTyping();
      return;
    }

    const now = Date.now();
    if (now - lastTypingSentAtRef.current >= 500) {
      const sent = socketService.startTyping(chat._id, handleTypingAck);
      if (sent) {
        isTypingRef.current = true;
        lastTypingSentAtRef.current = now;
      }
    }
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(stopTyping, 1200);
  };

  const handleSendMessage = (event) => {
    event.preventDefault();
    const content = messageText.trim();
    if (!chat || !content || sendMessageMutation.isPending) return;
    stopTyping();

    sendMessageMutation.mutate(
      { chatId: chat._id, content },
      { onSuccess: () => setMessageText("") },
    );
  };

  return (
    <Box
      display={{ base: chat ? "flex" : "none", md: "flex" }}
      flexDirection="column"
      flex="1"
      w={{ base: "100%", md: "auto" }}
      minW={0}
      minH={0}
      h="100%"
      bg="white"
      borderWidth="1px"
      borderColor="whiteAlpha.800"
      borderRadius="xl"
      boxShadow="0 12px 32px rgba(8, 10, 34, 0.12)"
      overflow="hidden"
    >
      {!chat ? (
        <Box display="grid" flex="1" placeItems="center" p={6}>
          <Box textAlign="center" maxW="sm">
            <Text fontSize="lg" fontWeight="semibold" color="gray.700">
              Your conversations
            </Text>
            <Text color="gray.500" mt={1}>
              Select a chat to pick up where you left off.
            </Text>
          </Box>
        </Box>
      ) : (
        <>
          <Box
            display="flex"
            alignItems="center"
            gap={{ base: 2, md: 3 }}
            px={{ base: 3, md: 5 }}
            py={4}
            borderBottomWidth="1px"
            borderColor="gray.200"
            bg="white"
          >
            <Button
              type="button"
              size="sm"
              variant="ghost"
              w="9"
              h="9"
              minW="9"
              p={0}
              borderRadius="full"
              display={{ base: "inline-flex", md: "none" }}
              aria-label="Back to chats"
              _hover={{ bg: "purple.50", color: "purple.700" }}
              onClick={onBackToChats}
            >
              <i className="fas fa-arrow-left" aria-hidden="true" />
            </Button>
            <Avatar.Root size="md">
              <Avatar.Fallback name={chatName} />
              {otherUser?.pic && (
                <Avatar.Image src={otherUser.pic} alt={`${chatName} profile`} />
              )}
            </Avatar.Root>
            <Box flex="1" minW={0}>
              <Text fontWeight="semibold" truncate>
                {chatName}
              </Text>
              <Text fontSize="xs" color="gray.500">
                {chat.isGroupChat
                  ? `${chat.users?.length || 0} members`
                  : "Direct message"}
              </Text>
            </Box>
            {chat.isGroupChat && (
              <Button
                type="button"
                size="sm"
                variant="subtle"
                colorPalette="purple"
                onClick={onManageGroup}
              >
                <Text display={{ base: "none", sm: "inline" }}>
                  Group details
                </Text>
                <Text display={{ base: "inline", sm: "none" }}>
                  Details
                </Text>
              </Button>
            )}
          </Box>

          <Box
            ref={messagesContainerRef}
            flex="1"
            minH={0}
            overflowY="auto"
            p={{ base: 4, md: 6 }}
            bg="gray.50"
            role="log"
            aria-label="Messages"
          >
            {socketStatus === "connected" && (
              <Text color="green.600" fontSize="xs" mb={2} role="status">
                Live updates connected
              </Text>
            )}
            {socketError && (
              <Text role="alert" color="orange.700" fontSize="sm" mb={2}>
                Live updates unavailable: {socketError}
              </Text>
            )}
            {typingError && (
              <Text role="alert" color="orange.700" fontSize="sm" mb={2}>
                {typingError}
              </Text>
            )}
            {messagesQuery.isPending && (
              <Text role="status">Loading messages...</Text>
            )}
            {messagesQuery.isError && (
              <Text role="alert" color="red.600">
                {getApiErrorMessage(messagesQuery.error)}
              </Text>
            )}
            {messagesQuery.isSuccess && messagesQuery.data.length === 0 && (
              <Box
                display="grid"
                h="100%"
                minH="160px"
                placeContent="center"
                textAlign="center"
              >
                <Text fontWeight="medium" color="gray.700">
                  This is the beginning of the conversation
                </Text>
                <Text color="gray.500" fontSize="sm" mt={1}>
                  Send a message to get things started.
                </Text>
              </Box>
            )}
            {messagesQuery.data?.map((message) => {
              const isOwnMessage =
                message.sender?._id === currentUser?._id;

              return (
                <Box
                  key={message._id}
                  display="flex"
                  justifyContent={isOwnMessage ? "flex-end" : "flex-start"}
                  mb={3}
                >
                  <Box
                    maxW="75%"
                    px={3}
                    py={2}
                    borderRadius="lg"
                    bg={isOwnMessage ? "purple.600" : "white"}
                    color={isOwnMessage ? "white" : "gray.900"}
                    boxShadow={isOwnMessage ? "none" : "sm"}
                  >
                    {chat.isGroupChat && !isOwnMessage && (
                      <Text fontSize="xs" fontWeight="semibold" mb={1}>
                        {message.sender?.name || "User"}
                      </Text>
                    )}
                    <Text whiteSpace="pre-wrap">{message.content}</Text>
                  </Box>
                </Box>
              );
            })}
          </Box>
          <Box
            minH="28px"
            px={4}
            display="flex"
            alignItems="center"
            bg="gray.50"
            aria-live="polite"
          >
            <Text
              color="purple.700"
              fontSize="sm"
              fontWeight="medium"
              visibility={typingLabel ? "visible" : "hidden"}
              role="status"
            >
              {typingLabel || " "}
            </Text>
          </Box>
          <Box
            as="form"
            onSubmit={handleSendMessage}
            p={3}
            borderTopWidth="1px"
            borderColor="gray.200"
            bg="white"
            flexShrink={0}
          >
            {sendMessageMutation.isError && (
              <Text role="alert" color="red.600" fontSize="sm" mb={2}>
                {getApiErrorMessage(sendMessageMutation.error)}
              </Text>
            )}
            <HStack>
              <Input
                aria-label="Write a message"
                placeholder="Type a message..."
                value={messageText}
                onChange={handleMessageChange}
                disabled={sendMessageMutation.isPending}
              />
              <Button
                type="submit"
                colorPalette="purple"
                disabled={!messageText.trim() || sendMessageMutation.isPending}
              >
                {sendMessageMutation.isPending ? "Sending..." : "Send"}
              </Button>
            </HStack>
          </Box>
        </>
      )}
    </Box>
  );
};

export default ChatBox;