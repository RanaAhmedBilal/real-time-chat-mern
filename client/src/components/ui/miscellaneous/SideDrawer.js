import { Avatar, Box, Text, Button, Tooltip, Menu } from "@chakra-ui/react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { logOut, selectCurrentUser } from "../../../features/auth/authSlice";
import { useUnreadMessageCountQuery } from "../../../features/chats/messageHooks";
import { useCurrentUserQuery } from "../../../features/users/userHooks";
import ProfileModel from "./ProfileModel";
import UserSearchDrawer from "./UserSearchDrawer";

function getMessagePreview(content) {
  const words = (content || "").trim().split(/\s+/).filter(Boolean);
  return words.length > 8 ? `${words.slice(0, 8).join(" ")}...` : words.join(" ");
}

const SideDrawer = ({ onOpenChat }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const authUser = useSelector(selectCurrentUser);
  const currentUserQuery = useCurrentUserQuery();
  const unreadMessagesQuery = useUnreadMessageCountQuery();
  const user = currentUserQuery.data ?? authUser;
  const unreadCount = unreadMessagesQuery.data?.count ?? 0;
  const unreadMessages = unreadMessagesQuery.data?.messages ?? [];
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  const handleLogout = () => {
    dispatch(logOut());
    queryClient.clear();
    navigate("/", { replace: true });
  };

  return (
    <>
      <Box
        display="grid"
        gridTemplateColumns="1fr auto 1fr"
        alignItems="center"
        bg="white"
        w="100%"
        minH="64px"
        px={{ base: 3, md: 5 }}
        py={2}
        borderWidth="1px"
        borderColor="gray.200"
        borderRadius="md"
        boxShadow="sm"
      >
        <Tooltip.Root positioning={{ placement: "bottom-end" }}>
          <Tooltip.Trigger asChild>
            <Button
              variant="ghost"
              justifySelf="start"
              _hover={{ background: "gray.200" }}
              onClick={() => setIsSearchOpen(true)}
            >
              <i className="fas fa-search"></i>
              <Text display={{ base: "none", md: "inline" }} px={2}>
                Search
              </Text>
            </Button>
          </Tooltip.Trigger>
          <Tooltip.Positioner>
            <Tooltip.Content>
              <Tooltip.Arrow>
                <Tooltip.ArrowTip />
              </Tooltip.Arrow>
              Search Users to chat
            </Tooltip.Content>
          </Tooltip.Positioner>
        </Tooltip.Root>

        <Text fontSize="2xl" fontFamily="Work sans" fontWeight="semibold">
          Talkative
        </Text>
        <Box justifySelf="end">
            <Menu.Root>
                <Menu.Trigger asChild>
                    <Button
                      variant="ghost"
                      _hover={{ background: "gray.200" }}
                      aria-label={`Notifications, ${unreadCount} unread messages`}
                    >
                        <Box
                          position="relative"
                          display="inline-flex"
                          alignItems="center"
                        >
                          <i className="fas fa-bell"></i>
                          {unreadCount > 0 && (
                            <Box
                              position="absolute"
                              top="-2"
                              right="-3"
                              minW="18px"
                              h="18px"
                              px={1}
                              borderRadius="full"
                              bg="red.500"
                              color="white"
                              fontSize="10px"
                              fontWeight="bold"
                              display="flex"
                              alignItems="center"
                              justifyContent="center"
                            >
                              {unreadCount > 99 ? "99+" : unreadCount}
                            </Box>
                          )}
                        </Box>
                    </Button>
                </Menu.Trigger>
                <Menu.Positioner>
                    <Menu.Content minW="280px" maxW="360px" maxH="360px" overflowY="auto">
                        {unreadMessagesQuery.isPending && (
                          <Menu.Item value="loading-unread" disabled>
                            Loading unread messages...
                          </Menu.Item>
                        )}
                        {unreadMessagesQuery.isError && (
                          <Menu.Item value="unread-error" disabled>
                            Unable to load unread messages
                          </Menu.Item>
                        )}
                        {!unreadMessagesQuery.isPending &&
                          !unreadMessagesQuery.isError &&
                          unreadMessages.length === 0 && (
                            <Menu.Item value="no-unread" disabled>
                              No unread messages
                            </Menu.Item>
                          )}
                        {unreadMessages.map((message) => (
                          <Menu.Item
                            key={message._id}
                            value={`unread-${message._id}`}
                            onClick={() => onOpenChat?.(message.chatId)}
                          >
                            <Box minW={0} w="100%">
                              <Text fontWeight="semibold" truncate>
                                {message.senderName}
                              </Text>
                              <Text fontSize="sm" color="gray.600" truncate>
                                {getMessagePreview(message.content)}
                              </Text>
                            </Box>
                          </Menu.Item>
                        ))}
                    </Menu.Content>
                </Menu.Positioner>
            </Menu.Root>
            <Menu.Root>
                <Menu.Trigger asChild>
                    <Button
                      variant="ghost"
                      _hover={{ background: "gray.200" }}
                      ml={2}
                      aria-label={user?.name ? `${user.name} profile menu` : "Profile menu"}
                    >
                        <Avatar.Root size="sm">
                            <Avatar.Fallback name={user?.name || "User"} />
                            {user?.pic && <Avatar.Image src={user.pic} alt={`${user.name || "User"} profile`} />}
                        </Avatar.Root>
                        <i className="fas fa-chevron-down"></i>
                    </Button>
                </Menu.Trigger>
                <Menu.Positioner>
                    <Menu.Content>
                        <Menu.Item
                          value="profile"
                          onClick={() => setIsProfileOpen(true)}
                        >
                          {user?.name || "Your profile"}
                          {user?.email && <Text fontSize="sm" color="gray.500">{user.email}</Text>}
                        </Menu.Item>
                        {currentUserQuery.isError && (
                          <Menu.Item value="profile-error" disabled>
                            Unable to load profile from server
                          </Menu.Item>
                        )}
                        <Menu.Item value="logout" onClick={handleLogout}>
                          Logout
                        </Menu.Item>
                    </Menu.Content>
                </Menu.Positioner>
            </Menu.Root>
        </Box>
      </Box>
      <ProfileModel
        user={user}
        isLoading={currentUserQuery.isLoading}
        isError={currentUserQuery.isError}
        open={isProfileOpen}
        onOpenChange={setIsProfileOpen}
      />
      <UserSearchDrawer
        open={isSearchOpen}
        onOpenChange={setIsSearchOpen}
      />
    </>
  );
};

export default SideDrawer;
