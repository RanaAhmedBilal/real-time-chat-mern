import { Box } from "@chakra-ui/react";
import { useSelector } from "react-redux";
import { useEffect, useState } from "react";
import {
  selectAuthToken,
  selectCurrentUser,
} from "../features/auth/authSlice";
import { useChatsQuery } from "../features/chats/chatHooks";
import { useCurrentUserQuery } from "../features/users/userHooks";
import { useSocket } from "../app/SocketProvider";
import SideDrawer from "../components/ui/miscellaneous/SideDrawer";
import MyChats from "../components/ui/MyChats";
import ChatBox from "../components/ui/ChatBox";
import GroupChatDialog from "../components/ui/GroupChatDialog";

const ChatPage = () => {
  const [selectedChatId, setSelectedChatId] = useState(null);
  const [groupDialogMode, setGroupDialogMode] = useState("create");
  const [isGroupDialogOpen, setIsGroupDialogOpen] = useState(false);
  const [roomError, setRoomError] = useState(null);
  const token = useSelector(selectAuthToken);
  const { service: socketService, status: socketStatus, error: socketError } =
    useSocket();
  const authUser = useSelector(selectCurrentUser);
  const chatsQuery = useChatsQuery();
  const chats = chatsQuery.data ?? [];
  const selectedChat =
    chats.find((chat) => chat._id === selectedChatId) ?? null;
  const currentUserQuery = useCurrentUserQuery();
  const currentUser = currentUserQuery.data ?? authUser;

  const openGroupDialog = (mode) => {
    setGroupDialogMode(mode);
    setIsGroupDialogOpen(true);
  };

  useEffect(() => {
    if (
      !socketService ||
      socketStatus !== "connected" ||
      !selectedChat?._id
    ) {
      setRoomError(null);
      return undefined;
    }

    let active = true;
    setRoomError(null);
    socketService.joinChat(selectedChat._id, (response) => {
      if (!active || response?.status === "ok") return;
      setRoomError(response?.message || "Unable to join live chat.");
    });

    return () => {
      active = false;
    };
  }, [selectedChat?._id, socketService, socketStatus]);

  return (
    <div className="chat-page">
      {token && <SideDrawer onOpenChat={setSelectedChatId} />}
      <Box
        className="chat-workspace"
        display="flex"
        flex="1"
        w="100%"
        minH={0}
        overflow="hidden"
      >
        {token && (
          <MyChats
            chats={chats}
            currentUser={currentUser}
            isLoading={chatsQuery.isPending}
            error={chatsQuery.error}
            selectedChatId={selectedChat?._id ?? null}
            onSelectChat={(chat) => setSelectedChatId(chat._id)}
            onCreateGroup={() => openGroupDialog("create")}
          />
        )}
        {token && (
          <ChatBox
            chat={selectedChat}
            currentUser={currentUser}
            socketService={socketService}
            socketStatus={socketStatus}
            socketError={roomError || socketError}
            onManageGroup={() => openGroupDialog("manage")}
            onBackToChats={() => setSelectedChatId(null)}
          />
        )}
      </Box>
      {token && (
        <GroupChatDialog
          open={isGroupDialogOpen}
          mode={groupDialogMode}
          chat={selectedChat}
          currentUser={currentUser}
          onClose={() => setIsGroupDialogOpen(false)}
          onChatCreated={(chat) => {
            setSelectedChatId(chat._id);
            setIsGroupDialogOpen(false);
          }}
        />
      )}
    </div>
  );
};

export default ChatPage;
