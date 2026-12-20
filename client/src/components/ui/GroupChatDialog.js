import {
  Box,
  Button,
  CloseButton,
  Dialog,
  HStack,
  Input,
  Portal,
  Text,
  VStack,
} from "@chakra-ui/react";
import { useEffect, useMemo, useState } from "react";
import {
  useAddUserToGroupMutation,
  useCreateGroupChatMutation,
  useRemoveUserFromGroupMutation,
  useRenameGroupChatMutation,
} from "../../features/chats/chatHooks";
import { useUsersQuery } from "../../features/users/userHooks";
import { getApiErrorMessage } from "../../utils/apiError";

const getUserId = (user) =>
  typeof user === "string" ? user : user?._id;

const GroupChatDialog = ({
  open,
  mode,
  chat,
  currentUser,
  onClose,
  onChatCreated,
}) => {
  const [groupName, setGroupName] = useState("");
  const [searchText, setSearchText] = useState("");
  const [selectedUsers, setSelectedUsers] = useState([]);
  const usersQuery = useUsersQuery(searchText, open);
  const createMutation = useCreateGroupChatMutation();
  const renameMutation = useRenameGroupChatMutation();
  const addUserMutation = useAddUserToGroupMutation();
  const removeUserMutation = useRemoveUserFromGroupMutation();
  const isCreating = mode === "create";
  const currentUserId = currentUser?._id;
  const isBusy =
    createMutation.isPending ||
    renameMutation.isPending ||
    addUserMutation.isPending ||
    removeUserMutation.isPending;

  useEffect(() => {
    if (!open) return;

    setGroupName(isCreating ? "" : chat?.chatName || "");
    setSearchText("");
    setSelectedUsers([]);
  }, [open, isCreating, chat?._id, chat?.chatName]);

  const existingUserIds = useMemo(
    () => new Set((chat?.users || []).map(getUserId)),
    [chat?.users],
  );
  const selectedUserIds = useMemo(
    () =>
      new Set([
        ...selectedUsers.map(getUserId),
        ...(isCreating ? [currentUserId] : [...existingUserIds]),
      ]),
    [selectedUsers, isCreating, currentUserId, existingUserIds],
  );
  const availableUsers = (usersQuery.data || []).filter(
    (user) => !selectedUserIds.has(user._id),
  );

  const handleCreate = (event) => {
    event.preventDefault();
    const name = groupName.trim();
    if (!name || selectedUsers.length < 2 || createMutation.isPending) return;

    createMutation.mutate(
      { name, userIds: selectedUsers.map(getUserId) },
      { onSuccess: onChatCreated },
    );
  };

  const handleRename = (event) => {
    event.preventDefault();
    const chatName = groupName.trim();
    if (!chatName || !chat || chatName === chat.chatName) return;

    renameMutation.mutate({ chatId: chat._id, chatName });
  };

  const handleAddUser = (userId) => {
    if (!chat || addUserMutation.isPending) return;
    addUserMutation.mutate(
      { chatId: chat._id, userId },
      { onSuccess: () => setSearchText("") },
    );
  };

  const handleRemoveUser = (userId) => {
    if (!chat || removeUserMutation.isPending) return;
    removeUserMutation.mutate(
      { chatId: chat._id, userId },
      {
        onSuccess: () => {
          if (userId === currentUserId) onClose();
        },
      },
    );
  };

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(details) => {
        if (!isBusy) onClose(details.open);
      }}
      size="md"
      placement="center"
    >
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner>
          <Dialog.Content>
            <Dialog.Header>
              <Dialog.Title>
                {isCreating ? "Create Group Chat" : "Manage Group"}
              </Dialog.Title>
            </Dialog.Header>
            <Dialog.Body>
              {isCreating ? (
                <VStack as="form" align="stretch" gap={3} onSubmit={handleCreate}>
                  <Input
                    aria-label="Group name"
                    placeholder="Group name"
                    maxLength={100}
                    value={groupName}
                    onChange={(event) => setGroupName(event.target.value)}
                    disabled={isBusy}
                  />
                  {selectedUsers.length > 0 && (
                    <HStack gap={2} flexWrap="wrap">
                      {selectedUsers.map((user) => (
                        <Button
                          key={user._id}
                          type="button"
                          size="xs"
                          colorPalette="purple"
                          variant="subtle"
                          onClick={() =>
                            setSelectedUsers((users) =>
                              users.filter((selected) => selected._id !== user._id),
                            )
                          }
                        >
                          {user.name} ×
                        </Button>
                      ))}
                    </HStack>
                  )}
                  <Input
                    aria-label="Search users to add"
                    placeholder="Add users by name, email, or ID"
                    value={searchText}
                    onChange={(event) => setSearchText(event.target.value)}
                    disabled={isBusy}
                  />
                  {usersQuery.isFetching && (
                    <Text role="status" fontSize="sm">
                      Searching users...
                    </Text>
                  )}
                  {usersQuery.isError && (
                    <Text role="alert" color="red.600" fontSize="sm">
                      {getApiErrorMessage(usersQuery.error)}
                    </Text>
                  )}
                  {availableUsers.length > 0 && (
                    <VStack align="stretch" gap={1} maxH="36" overflowY="auto">
                      {availableUsers.map((user) => (
                        <Button
                          key={user._id}
                          type="button"
                          variant="ghost"
                          justifyContent="flex-start"
                          h="auto"
                          py={2}
                          onClick={() =>
                            setSelectedUsers((users) => [...users, user])
                          }
                        >
                          <Box minW={0} textAlign="left">
                            <Text fontWeight="medium" truncate>
                              {user.name || "User"}
                            </Text>
                            <Text color="gray.500" fontSize="sm" truncate>
                              {user.email}
                            </Text>
                          </Box>
                        </Button>
                      ))}
                    </VStack>
                  )}
                  {searchText.trim() &&
                    usersQuery.isSuccess &&
                    availableUsers.length === 0 && (
                      <Text color="gray.500" fontSize="sm">
                        No available users found.
                      </Text>
                    )}
                  <Text color="gray.500" fontSize="sm">
                    Choose at least two people to create a group.
                  </Text>
                  {createMutation.isError && (
                    <Text role="alert" color="red.600" fontSize="sm">
                      {getApiErrorMessage(createMutation.error)}
                    </Text>
                  )}
                  <Button
                    type="submit"
                    colorPalette="blue"
                    alignSelf="flex-end"
                    disabled={
                      !groupName.trim() ||
                      selectedUsers.length < 2 ||
                      isBusy
                    }
                  >
                    {createMutation.isPending ? "Creating..." : "Create Chat"}
                  </Button>
                </VStack>
              ) : (
                <VStack align="stretch" gap={4}>
                  <Box
                    as="form"
                    display="flex"
                    gap={2}
                    onSubmit={handleRename}
                  >
                    <Input
                      aria-label="Group name"
                      placeholder="Group name"
                      maxLength={100}
                      value={groupName}
                      onChange={(event) => setGroupName(event.target.value)}
                      disabled={isBusy}
                    />
                    <Button
                      type="submit"
                      colorPalette="purple"
                      disabled={
                        !groupName.trim() ||
                        groupName.trim() === chat?.chatName ||
                        isBusy
                      }
                    >
                      {renameMutation.isPending ? "Updating..." : "Update"}
                    </Button>
                  </Box>
                  {renameMutation.isError && (
                    <Text role="alert" color="red.600" fontSize="sm">
                      {getApiErrorMessage(renameMutation.error)}
                    </Text>
                  )}

                  <Box>
                    <Text fontSize="sm" fontWeight="semibold" mb={2}>
                      Members
                    </Text>
                    <HStack gap={2} flexWrap="wrap">
                      {(chat?.users || []).map((user) => {
                        const userId = getUserId(user);
                        const name =
                          typeof user === "string" ? "Group member" : user.name;
                        if (!userId) return null;

                        return (
                          <HStack
                            key={userId}
                            gap={1}
                            px={2}
                            py={1}
                            borderRadius="full"
                            bg="purple.100"
                            color="purple.900"
                          >
                            <Text fontSize="sm">{name}</Text>
                            {userId !== currentUserId && (
                              <Button
                                type="button"
                                size="xs"
                                variant="plain"
                                aria-label={`Remove ${name} from group`}
                                disabled={isBusy}
                                onClick={() => handleRemoveUser(userId)}
                              >
                                ×
                              </Button>
                            )}
                          </HStack>
                        );
                      })}
                    </HStack>
                  </Box>

                  <Box>
                    <Input
                      aria-label="Search users to add"
                      placeholder="Add a user to group"
                      value={searchText}
                      onChange={(event) => setSearchText(event.target.value)}
                      disabled={isBusy}
                    />
                    {usersQuery.isFetching && (
                      <Text role="status" fontSize="sm" mt={2}>
                        Searching users...
                      </Text>
                    )}
                    {usersQuery.isError && (
                      <Text role="alert" color="red.600" fontSize="sm" mt={2}>
                        {getApiErrorMessage(usersQuery.error)}
                      </Text>
                    )}
                    {availableUsers.length > 0 && (
                      <VStack
                        align="stretch"
                        gap={1}
                        maxH="36"
                        overflowY="auto"
                        mt={2}
                      >
                        {availableUsers.map((user) => (
                          <Button
                            key={user._id}
                            type="button"
                            variant="ghost"
                            justifyContent="flex-start"
                            h="auto"
                            py={2}
                            disabled={isBusy}
                            onClick={() => handleAddUser(user._id)}
                          >
                            <Box minW={0} textAlign="left">
                              <Text fontWeight="medium" truncate>
                                {user.name || "User"}
                              </Text>
                              <Text color="gray.500" fontSize="sm" truncate>
                                {user.email}
                              </Text>
                            </Box>
                          </Button>
                        ))}
                      </VStack>
                    )}
                    {searchText.trim() &&
                      usersQuery.isSuccess &&
                      availableUsers.length === 0 && (
                        <Text color="gray.500" fontSize="sm" mt={2}>
                          No available users found.
                        </Text>
                      )}
                    {addUserMutation.isError && (
                      <Text role="alert" color="red.600" fontSize="sm" mt={2}>
                        {getApiErrorMessage(addUserMutation.error)}
                      </Text>
                    )}
                  </Box>

                  {removeUserMutation.isError && (
                    <Text role="alert" color="red.600" fontSize="sm">
                      {getApiErrorMessage(removeUserMutation.error)}
                    </Text>
                  )}
                  <Button
                    type="button"
                    colorPalette="red"
                    variant="outline"
                    alignSelf="flex-end"
                    disabled={!currentUserId || isBusy}
                    onClick={() => handleRemoveUser(currentUserId)}
                  >
                    {removeUserMutation.isPending &&
                    removeUserMutation.variables?.userId === currentUserId
                      ? "Leaving..."
                      : "Leave Group"}
                  </Button>
                </VStack>
              )}
            </Dialog.Body>
            <Dialog.CloseTrigger asChild>
              <CloseButton
                size="sm"
                position="absolute"
                top={2}
                right={2}
                disabled={isBusy}
              />
            </Dialog.CloseTrigger>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  );
};

export default GroupChatDialog;
