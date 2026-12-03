import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  ContactDetails,
  ConversationSidebar,
  ConversationStage,
  NewMessageDialog,
} from "@/components/direct-messages";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuthUser, useDocumentTitle } from "@/hooks";
import { useSocketStore } from "@/hooks/useSocketStore";
import {
  DIRECT_MESSAGE_PAGE_SIZE,
  directMessageKeys,
  useDirectConversations,
  useDirectMessages,
  useLoadEarlierDirectMessages,
  useSendDirectMessage,
} from "@/services/direct-messages";
import { usePublicUserProfile } from "@/services/profile";
import type { DirectMessage, DirectMessageUser } from "@/types/direct-message";

export const DirectMessagesPage = () => {
  useDocumentTitle("Messages");
  const { user, accessToken } = useAuthUser();
  const socket = useSocketStore((state) => state.socket);
  const connectSocket = useSocketStore((state) => state.connect);
  const queryClient = useQueryClient();
  const { data: conversations = [], isLoading: conversationsLoading } = useDirectConversations();
  const [activeConversationId, setActiveConversationId] = useState<string>();
  const [detailsOpen, setDetailsOpen] = useState(true);
  const [isTyping, setIsTyping] = useState(false);
  const [composeOpen, setComposeOpen] = useState(false);
  const [draftRecipient, setDraftRecipient] = useState<DirectMessageUser>();
  const typingTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [searchParams, setSearchParams] = useSearchParams();
  // Profiles and friend lists link here with ?userId= to open a conversation with that person.
  const requestedUserId = searchParams.get("userId");
  const { data: requestedProfile } = usePublicUserProfile(
    requestedUserId && requestedUserId !== user?.id ? requestedUserId : undefined,
  );
  const [mobilePane, setMobilePane] = useState<"list" | "chat">(requestedUserId ? "chat" : "list");
  const [connected, setConnected] = useState(Boolean(socket?.connected));

  const sortedConversations = useMemo(
    () =>
      [...conversations].sort((left, right) => {
        const leftDate = left.directMessages[0]?.createdAt || left.createdAt;
        const rightDate = right.directMessages[0]?.createdAt || right.createdAt;
        return new Date(rightDate).getTime() - new Date(leftDate).getTime();
      }),
    [conversations],
  );

  useEffect(() => {
    if (
      !requestedUserId &&
      !activeConversationId &&
      !draftRecipient &&
      sortedConversations.length > 0
    ) {
      setActiveConversationId(sortedConversations[0].id);
    }
  }, [activeConversationId, draftRecipient, requestedUserId, sortedConversations]);

  useEffect(() => {
    if (!requestedUserId || conversationsLoading) return;
    const existing = sortedConversations.find(
      (conversation) =>
        conversation.userOneId === requestedUserId || conversation.userTwoId === requestedUserId,
    );
    if (existing) {
      setDraftRecipient(undefined);
      setActiveConversationId(existing.id);
    } else if (requestedProfile) {
      setActiveConversationId(undefined);
      setDraftRecipient({
        id: requestedProfile.id,
        username: requestedProfile.username,
        avatar: requestedProfile.avatar,
        bio: requestedProfile.bio,
      });
    } else {
      return;
    }
    setMobilePane("chat");
    setSearchParams({}, { replace: true });
  }, [
    conversationsLoading,
    requestedProfile,
    requestedUserId,
    setSearchParams,
    sortedConversations,
  ]);

  useEffect(() => {
    if (!socket) {
      setConnected(false);
      return;
    }
    const update = () => setConnected(socket.connected);
    update();
    socket.on("connect", update);
    socket.on("disconnect", update);
    return () => {
      socket.off("connect", update);
      socket.off("disconnect", update);
    };
  }, [socket]);

  useEffect(() => {
    if (accessToken && !socket?.connected) connectSocket(accessToken);
  }, [accessToken, connectSocket, socket?.connected]);

  useEffect(
    () => () => {
      clearTimeout(typingTimer.current);
    },
    [],
  );

  const activeConversation = sortedConversations.find(
    (conversation) => conversation.id === activeConversationId,
  );
  const participant =
    draftRecipient ||
    (activeConversation
      ? activeConversation.userOneId === user?.id
        ? activeConversation.userTwo
        : activeConversation.userOne
      : undefined);
  const { data: messages = [], isLoading: messagesLoading } =
    useDirectMessages(activeConversationId);
  const { mutate: sendMessage, isPending: isSending } = useSendDirectMessage();
  const { mutate: loadEarlier, isPending: isLoadingEarlier } =
    useLoadEarlierDirectMessages(activeConversationId);
  // Conversations whose full history is loaded (an earlier-page request came back short).
  const [fullyLoaded, setFullyLoaded] = useState<Set<string>>(() => new Set());
  const hasEarlierMessages =
    Boolean(activeConversationId) &&
    messages.length >= DIRECT_MESSAGE_PAGE_SIZE &&
    !fullyLoaded.has(activeConversationId as string);

  const handleLoadEarlier = () => {
    const conversationId = activeConversationId;
    const oldest = messages[0];
    if (!conversationId || !oldest) return;
    loadEarlier(oldest.id, {
      onSuccess: (earlierPage) => {
        if (earlierPage.length < DIRECT_MESSAGE_PAGE_SIZE) {
          setFullyLoaded((current) => new Set(current).add(conversationId));
        }
      },
    });
  };

  useEffect(() => {
    if (!socket || !activeConversationId) return;

    const join = () => socket.emit("join-conversation", { conversationId: activeConversationId });
    if (socket.connected) join();
    else socket.once("connect", join);

    return () => {
      socket.emit("leave-conversation", { conversationId: activeConversationId });
    };
  }, [activeConversationId, socket]);

  useEffect(() => {
    if (!socket || !activeConversationId) return;

    const upsertMessage = (message: DirectMessage) => {
      if (message.conversationId !== activeConversationId) return;
      queryClient.setQueryData<DirectMessage[]>(
        directMessageKeys.messages(activeConversationId),
        (current = []) => {
          const exists = current.some((item) => item.id === message.id);
          return exists
            ? current.map((item) => (item.id === message.id ? message : item))
            : [...current, message];
        },
      );
      queryClient.invalidateQueries({ queryKey: directMessageKeys.conversations });
    };
    const deleteMessage = ({ id }: { id: string }) => {
      queryClient.setQueryData<DirectMessage[]>(
        directMessageKeys.messages(activeConversationId),
        (current = []) =>
          current.map((message) =>
            message.id === id ? { ...message, deleted: true, content: null } : message,
          ),
      );
    };
    const typingStart = ({ channelId, userId }: { channelId: string; userId: string }) => {
      if (channelId === activeConversationId && userId !== user?.id) setIsTyping(true);
    };
    const typingStop = ({ channelId, userId }: { channelId: string; userId: string }) => {
      if (channelId === activeConversationId && userId !== user?.id) setIsTyping(false);
    };

    socket.on("new-direct-message", upsertMessage);
    socket.on("update-direct-message", upsertMessage);
    socket.on("delete-direct-message", deleteMessage);
    socket.on("typing-start", typingStart);
    socket.on("typing-stop", typingStop);

    return () => {
      socket.off("new-direct-message", upsertMessage);
      socket.off("update-direct-message", upsertMessage);
      socket.off("delete-direct-message", deleteMessage);
      socket.off("typing-start", typingStart);
      socket.off("typing-stop", typingStop);
    };
  }, [activeConversationId, queryClient, socket, user?.id]);

  const handleTyping = (typing: boolean) => {
    if (!socket || !activeConversationId) return;
    clearTimeout(typingTimer.current);
    socket.emit(typing ? "typing-start" : "typing-stop", { channelId: activeConversationId });
    if (typing) {
      typingTimer.current = setTimeout(() => {
        socket.emit("typing-stop", { channelId: activeConversationId });
      }, 1200);
    }
  };

  const handleSend = (content: string) => {
    if (!participant) return;
    sendMessage(
      { receiverId: participant.id, content },
      {
        onSuccess: (message) => {
          setActiveConversationId(message.conversationId);
          setDraftRecipient(undefined);
        },
      },
    );
  };

  const handleSelectConversation = (conversationId: string) => {
    setDraftRecipient(undefined);
    setActiveConversationId(conversationId);
    setMobilePane("chat");
  };

  const handleSelectRecipient = (recipient: DirectMessageUser) => {
    const existing = sortedConversations.find(
      (conversation) =>
        conversation.userOneId === recipient.id || conversation.userTwoId === recipient.id,
    );
    if (existing) {
      handleSelectConversation(existing.id);
    } else {
      setActiveConversationId(undefined);
      setDraftRecipient(recipient);
      setMobilePane("chat");
    }
    setComposeOpen(false);
  };

  return (
    <div className="flex h-full min-h-0 w-full gap-2 overflow-hidden bg-[#f8f9ff] p-2">
      <ConversationSidebar
        conversations={sortedConversations}
        currentUserId={user?.id || ""}
        activeConversationId={activeConversationId}
        isLoading={conversationsLoading}
        onSelect={handleSelectConversation}
        onCompose={() => setComposeOpen(true)}
        mobileVisible={mobilePane === "list"}
        connected={connected}
      />
      <ConversationStage
        participant={participant}
        currentUserId={user?.id || ""}
        messages={messages}
        isLoading={conversationsLoading || messagesLoading}
        hasEarlierMessages={hasEarlierMessages}
        isLoadingEarlier={isLoadingEarlier}
        onLoadEarlier={handleLoadEarlier}
        isSending={isSending}
        isTyping={isTyping}
        onSend={handleSend}
        onTyping={handleTyping}
        onToggleDetails={() => setDetailsOpen((open) => !open)}
        onCompose={() => setComposeOpen(true)}
        onBack={() => setMobilePane("list")}
        mobileVisible={mobilePane === "chat"}
      />
      {detailsOpen &&
        (conversationsLoading ? (
          <aside
            aria-label="Loading contact details"
            className="hidden w-72 shrink-0 overflow-hidden rounded-2xl bg-white shadow-sm xl:block xl:w-80"
          >
            <Skeleton className="h-24 w-full rounded-none bg-[#c3c0ff]" />
            <div className="-mt-10 flex flex-col items-center px-4">
              <Skeleton className="size-20 rounded-full ring-4 ring-white" />
              <Skeleton className="mt-3 h-5 w-32" />
              <Skeleton className="mt-2 h-3 w-20" />
              <Skeleton className="mt-4 h-3 w-full" />
              <Skeleton className="mt-2 h-3 w-4/5" />
              <div className="mt-5 grid w-full grid-cols-4 gap-2">
                {[0, 1, 2, 3].map((item) => (
                  <Skeleton className="h-14 rounded-xl" key={item} />
                ))}
              </div>
              <Skeleton className="mt-5 h-24 w-full rounded-xl" />
              <Skeleton className="mt-5 h-40 w-full rounded-xl" />
            </div>
          </aside>
        ) : (
          <ContactDetails participant={participant} messages={messages} />
        ))}
      {composeOpen && (
        <NewMessageDialog onClose={() => setComposeOpen(false)} onSelect={handleSelectRecipient} />
      )}
    </div>
  );
};

export default DirectMessagesPage;
