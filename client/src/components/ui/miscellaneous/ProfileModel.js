import {
  Avatar,
  Box,
  CloseButton,
  Drawer,
  Portal,
  Text,
  VStack,
} from "@chakra-ui/react";

const ProfileModel = ({ user, isLoading, isError, open, onOpenChange }) => {
  return (
    <Drawer.Root
      open={open}
      onOpenChange={(details) => onOpenChange(details.open)}
      size="sm"
    >
      <Portal>
        <Drawer.Backdrop />
        <Drawer.Positioner>
          <Drawer.Content>
            <Drawer.Header>
              <Drawer.Title>Profile</Drawer.Title>
            </Drawer.Header>
            <Drawer.Body>
              {user ? (
                <VStack gap={4}>
                  <Avatar.Root size="2xl">
                    <Avatar.Fallback name={user.name || "User"} />
                    {user.pic && (
                      <Avatar.Image
                        src={user.pic}
                        alt={`${user.name || "User"} profile`}
                      />
                    )}
                  </Avatar.Root>
                  <Box textAlign="center">
                    <Text fontWeight="semibold">{user.name}</Text>
                    <Text color="gray.500">{user.email}</Text>
                  </Box>
                </VStack>
              ) : (
                <Text role={isError ? "alert" : "status"}>
                  {isLoading
                    ? "Loading profile..."
                    : "Unable to load your profile."}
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

export default ProfileModel;
