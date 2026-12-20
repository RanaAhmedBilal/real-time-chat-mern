import { Avatar, Box, Button, HStack, Text, VStack } from "@chakra-ui/react";
import { getApiErrorMessage } from "../../utils/apiError";

const MyChats = ({
  chats,
  currentUser,
  isLoading,
  error,
  selectedChatId,
  onSelectChat,
  onCreateGroup,
}) => {
  const getChatDisplayUser = (chat) =>
    chat.users?.find((user) => user._id !== currentUser?._id);

  return (
    <Box
      display={{ base: selectedChatId ? "none" : "flex", md: "flex" }}
      flexDirection="column"
      w={{ base: "100%", md: "30%" }}
      maxW={{ md: "360px" }}
      minW={{ base: 0, md: "260px" }}
      h="100%"
      minH={0}
      flexShrink={0}
      bg="gray.50"
      borderWidth="1px"
      borderColor="whiteAlpha.800"
      borderRadius="xl"
      boxShadow="0 12px 32px rgba(8, 10, 34, 0.12)"
      p={{ base: 3, md: 4 }}
      overflow="hidden"
    >
      <HStack justify="space-between" gap={2} mb={4}>
        <Text fontSize="lg" fontWeight="semibold">
          My Chats
        </Text>
        <Button
          type="button"
          size="sm"
          colorPalette="purple"
          flexShrink={0}
          onClick={onCreateGroup}
        >
          New group +
        </Button>
      </HStack>
      {isLoading && <Text role="status">Loading chats...</Text>}
      {error && (
        <Text role="alert" color="red.600">
          {getApiErrorMessage(error)}
        </Text>
      )}
      {!isLoading && !error && chats.length === 0 && (
        <Text color="gray.500" fontSize="sm">
          No chats yet. Search for someone to start a conversation.
        </Text>
      )}
      {!error && chats.length > 0 && (
        <VStack align="stretch" gap={1.5} flex="1" minH={0} overflowY="auto">
          {chats.map((chat) => {
            const otherUser = getChatDisplayUser(chat);
            const name = chat.isGroupChat
              ? chat.chatName
              : otherUser?.name || chat.chatName || "Direct chat";

            return (
              <Button
                key={chat._id}
                type="button"
                variant="ghost"
                justifyContent="flex-start"
                textAlign="left"
                gap={3}
                w="100%"
                h="auto"
                minH="60px"
                p={3}
                whiteSpace="normal"
                borderRadius="lg"
                bg={selectedChatId === chat._id ? "purple.100" : "transparent"}
                color={selectedChatId === chat._id ? "purple.900" : "gray.800"}
                _hover={{
                  bg: selectedChatId === chat._id ? "purple.100" : "white",
                }}
                aria-pressed={selectedChatId === chat._id}
                onClick={() => onSelectChat(chat)}
              >
                <Avatar.Root size="md" flexShrink={0}>
                  <Avatar.Fallback name={name} />
                  {otherUser?.pic && (
                    <Avatar.Image src={otherUser.pic} alt={`${name} profile`} />
                  )}
                </Avatar.Root>
                <Box minW={0}>
                  <Text fontWeight="medium" truncate>
                    {name}
                  </Text>
                  {chat.latestMessage?.content && (
                    <Text
                      fontSize="sm"
                      color={selectedChatId === chat._id ? "purple.700" : "gray.500"}
                      truncate
                    >
                      {chat.latestMessage.content}
                    </Text>
                  )}
                </Box>
              </Button>
            );
          })}
        </VStack>
      )}
    </Box>
  );
};

export default MyChats;