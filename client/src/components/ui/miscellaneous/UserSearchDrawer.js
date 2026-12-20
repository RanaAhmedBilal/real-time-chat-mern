import {
  Avatar,
  Box,
  Button,
  CloseButton,
  Drawer,
  Input,
  Portal,
  Text,
  VStack,
} from "@chakra-ui/react";
import { useState } from "react";
import { useUsersQuery } from "../../../features/users/userHooks";
import { getApiErrorMessage } from "../../../utils/apiError";
import { useAccessChatMutation } from "../../../features/chats/chatHooks";

const UserSearchDrawer = ({ open, onOpenChange }) => {
  const [searchText, setSearchText] = useState("");
  const [submittedSearch, setSubmittedSearch] = useState("");
  const usersQuery = useUsersQuery(submittedSearch, open);
  const accessChatMutation = useAccessChatMutation();

  const handleSubmit = (event) => {
    event.preventDefault();
    const search = searchText.trim();
    if (!search) {
      setSubmittedSearch("");
      return;
    }

    if (search === submittedSearch) {
      usersQuery.refetch();
    } else {
      setSubmittedSearch(search);
    }
  };

  const handleUserSelect = (userId) => {
    accessChatMutation.mutate(userId, {
      onSuccess: () => onOpenChange(false),
    });
  };

  return (
    <Drawer.Root
      open={open}
      onOpenChange={(details) => onOpenChange(details.open)}
      placement="start"
      size="sm"
    >
      <Portal>
        <Drawer.Backdrop />
        <Drawer.Positioner>
          <Drawer.Content>
            <Drawer.Header>
              <Drawer.Title>Search Users</Drawer.Title>
            </Drawer.Header>
            <Drawer.Body>
              <form onSubmit={handleSubmit}>
                <Box display="flex" gap={2}>
                  <Input
                    aria-label="Search users by name, email, or ID"
                    placeholder="Search by name, email or ID"
                    value={searchText}
                    onChange={(event) => setSearchText(event.target.value)}
                  />
                  <Button
                    type="submit"
                    colorPalette="blue"
                    disabled={!searchText.trim() || usersQuery.isFetching}
                  >
                    {usersQuery.isFetching ? "..." : "Go"}
                  </Button>
                </Box>
              </form>

              {usersQuery.isFetching && (
                <Text role="status" mt={4}>
                  Searching users...
                </Text>
              )}
              {usersQuery.isError && (
                <Text role="alert" color="red.600" mt={4}>
                  {getApiErrorMessage(usersQuery.error)}
                </Text>
              )}
              {accessChatMutation.isError && (
                <Text role="alert" color="red.600" mt={4}>
                  {getApiErrorMessage(accessChatMutation.error)}
                </Text>
              )}
              {submittedSearch && usersQuery.isSuccess && (
                usersQuery.data.length > 0 ? (
                  <VStack align="stretch" gap={2} mt={4}>
                    {usersQuery.data.map((user) => (
                      <Button
                        key={user._id}
                        variant="ghost"
                        justifyContent="flex-start"
                        h="auto"
                        p={2}
                        whiteSpace="normal"
                        disabled={accessChatMutation.isPending}
                        onClick={() => handleUserSelect(user._id)}
                      >
                        <Avatar.Root size="sm">
                          <Avatar.Fallback name={user.name || "User"} />
                          {user.pic && (
                            <Avatar.Image
                              src={user.pic}
                              alt={`${user.name || "User"} profile`}
                            />
                          )}
                        </Avatar.Root>
                        <Box minW={0}>
                          <Text fontWeight="medium" truncate>
                            {user.name}
                          </Text>
                          <Text fontSize="sm" color="gray.500" truncate>
                            {accessChatMutation.isPending &&
                            accessChatMutation.variables === user._id
                              ? "Opening chat..."
                              : user.email}
                          </Text>
                        </Box>
                      </Button>
                    ))}
                  </VStack>
                ) : (
                  !usersQuery.isFetching && (
                    <Text mt={4}>No users found.</Text>
                  )
                )
              )}
              {!submittedSearch && (
                <Text mt={4} color="gray.500">
                  Search by a user&apos;s name, email, or ID.
                </Text>
              )}
            </Drawer.Body>
            <Drawer.CloseTrigger asChild>
              <CloseButton size="sm" position="absolute" top={2} right={2} />
            </Drawer.CloseTrigger>
          </Drawer.Content>
        </Drawer.Positioner>
      </Portal>
    </Drawer.Root>
  );
};

export default UserSearchDrawer;
