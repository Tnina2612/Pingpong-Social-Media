import { useQueryClient } from "@tanstack/react-query";
import { Hash, PanelLeft } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { useSocketStore } from "@/hooks/useSocketStore";
import { useGetMessages } from "@/services/chat";
import type { Channel } from "@/types";
import type { Message } from "@/types/message";
import { formatDate } from "@/utils";
import { ChannelHeader } from "./ChannelHeader";
import { MessageBubble } from "./MessageBubble";
import { MessageInput } from "./MessageInput";
import { VideoGrid } from "./VideoGrid";

interface Props {
  channel?: Channel | null;
  loading?: boolean;
  hasServer?: boolean;
  onToggleMembers?: () => void;
  onOpenChannels?: () => void;
}

export const ChatWindow = ({
  channel,
  loading = false,
  hasServer = true,
  onToggleMembers,
  onOpenChannels,
}: Props) => {
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading } = useGetMessages(
    channel?.id || "",
  );
  const messages = data?.pages ? data.pages.slice().reverse().flat() : [];
  const containerRef = useRef<HTMLDivElement>(null);
  const firstLoad = useRef(true);
  const bottomRef = useRef<HTMLDivElement>(null);
  const { socket } = useSocketStore();
  const queryClient = useQueryClient();
  const [replyMsg, setReplyMsg] = useState<Message | null>(null);

  const loadMore = useCallback(async () => {
    const container = containerRef.current;
    if (!container) return;
    const previousHeight = container.scrollHeight;
    await fetchNextPage();
    requestAnimationFrame(() => {
      container.scrollTop = container.scrollHeight - previousHeight;
    });
  }, [fetchNextPage]);

  const isNearBottom = useCallback(() => {
    const container = containerRef.current;
    if (!container) return false;
    return container.scrollHeight - container.scrollTop - container.clientHeight < 100;
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const handleScroll = () => {
      if (container.scrollTop < 50 && hasNextPage && !isFetchingNextPage) loadMore();
    };
    container.addEventListener("scroll", handleScroll);
    return () => container.removeEventListener("scroll", handleScroll);
  }, [hasNextPage, isFetchingNextPage, loadMore]);

  useEffect(() => {
    if (firstLoad.current && messages.length > 0) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
      firstLoad.current = false;
    }
  }, [messages.length]);

  useEffect(() => {
    if (channel?.id) firstLoad.current = true;
  }, [channel?.id]);

  useEffect(() => {
    if (!socket || !channel?.id) return;
    const join = () => socket.emit("join-channel", { channelId: channel.id });
    if (socket.connected) join();
    else socket.once("connect", join);
    return () => {
      socket.emit("leave-channel", { channelId: channel.id });
    };
  }, [socket, channel?.id]);

  useEffect(() => {
    if (!socket || !channel?.id) return;
    const handleNewMessage = (message: Message) => {
      const shouldScroll = isNearBottom();
      queryClient.setQueryData(["getmessages", channel.id], (oldData: any) => {
        if (!oldData) return oldData;
        return {
          ...oldData,
          pages: oldData.pages.map((page: Message[], index: number) =>
            index === oldData.pages.length - 1 ? [...page, message] : page,
          ),
        };
      });
      if (shouldScroll) {
        requestAnimationFrame(() => bottomRef.current?.scrollIntoView({ behavior: "smooth" }));
      }
    };
    socket.on("send-message", handleNewMessage);
    return () => {
      socket.off("send-message", handleNewMessage);
    };
  }, [socket, channel?.id, isNearBottom, queryClient]);

  useEffect(() => {
    if (!socket || !channel?.id) return;
    const handleUpdate = (updatedMessage: Message) => {
      queryClient.setQueryData(["getmessages", channel.id], (oldData: any) => {
        if (!oldData) return oldData;
        return {
          ...oldData,
          pages: oldData.pages.map((page: Message[]) =>
            page.map((message) => (message.id === updatedMessage.id ? updatedMessage : message)),
          ),
        };
      });
    };
    socket.on("update-message", handleUpdate);
    return () => {
      socket.off("update-message", handleUpdate);
    };
  }, [socket, channel?.id, queryClient]);

  useEffect(() => {
    if (!socket || !channel?.id) return;
    const handleDelete = ({ id }: { id: string }) => {
      queryClient.setQueryData(["getmessages", channel.id], (oldData: any) => {
        if (!oldData) return oldData;
        return {
          ...oldData,
          pages: oldData.pages.map((page: Message[]) =>
            page.map((message) => (message.id === id ? { ...message, deleted: true } : message)),
          ),
        };
      });
    };
    socket.on("delete-message", handleDelete);
    return () => {
      socket.off("delete-message", handleDelete);
    };
  }, [socket, channel?.id, queryClient]);

  if (!channel) {
    return (
      <section className="flex min-w-0 flex-1 flex-col bg-white">
        {hasServer && onOpenChannels && (
          <div className="flex h-16 shrink-0 items-center px-3 shadow-sm md:hidden">
            <button
              type="button"
              onClick={onOpenChannels}
              className="flex items-center gap-2 rounded-full px-3 py-2 text-[14px] font-semibold text-[#464555] hover:bg-[#eff4ff]"
            >
              <PanelLeft aria-hidden="true" className="size-5" /> Channels
            </button>
          </div>
        )}
        <div className="flex flex-1 items-center justify-center p-6">
          <div className="max-w-sm text-center">
            <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-[#e2dfff] text-[#3525cd]">
              <Hash aria-hidden="true" className="size-7" />
            </span>
            {loading ? (
              <h2 className="mt-4 text-[18px] font-bold text-[#0b1c30]">Loading communities…</h2>
            ) : hasServer ? (
              <>
                <h2 className="mt-4 text-[20px] leading-7 font-bold text-[#0b1c30]">
                  Pick a channel
                </h2>
                <p className="mt-1 text-[14px] leading-[22px] text-[#777587]">
                  Choose a text channel to start chatting, or create one with the + next to Text
                  Channels.
                </p>
              </>
            ) : (
              <>
                <h2 className="mt-4 text-[20px] leading-7 font-bold text-[#0b1c30]">
                  No communities yet
                </h2>
                <p className="mt-1 text-[14px] leading-[22px] text-[#777587]">
                  Create your first community with the + button in the left rail, then invite people
                  to join.
                </p>
              </>
            )}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="flex min-w-0 flex-1 flex-col bg-white">
      <ChannelHeader
        channel={channel.name}
        onOpenChannels={onOpenChannels}
        onToggleMembers={onToggleMembers}
      />
      <VideoGrid />

      <section
        ref={containerRef}
        aria-label="Messages list"
        className="flex-1 space-y-6 overflow-y-auto px-6 py-4 [scrollbar-color:#c7c4d8_transparent] [scrollbar-width:thin]"
      >
        {!hasNextPage && (
          <div className="rounded-2xl bg-gradient-to-r from-[#eff4ff] via-[#f8f9ff] to-[#eff4ff] px-6 py-4 shadow-xs">
            <span className="text-[11px] leading-[14px] font-bold tracking-wider text-[#3525cd] uppercase">
              Community Space
            </span>
            <h1 className="text-[20px] leading-7 font-bold text-[#0b1c30]">
              Welcome to #{channel.name}
            </h1>
            <p className="max-w-xl text-[14px] leading-[22px] text-[#464555]">
              This is the start of the #{channel.name} channel. Everyone in this community can read
              and reply to messages here.
            </p>
          </div>
        )}

        {isFetchingNextPage && (
          <div
            className="flex items-center gap-3 px-2"
            role="status"
            aria-label="Loading older messages"
          >
            <Skeleton className="size-9 rounded-full" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-3 w-32" />
              <Skeleton className="h-3 w-2/3" />
            </div>
          </div>
        )}

        {loading || isLoading ? (
          <div aria-label="Loading channel messages" className="space-y-6" role="status">
            <span className="sr-only">Loading channel messages…</span>
            {[0, 1, 2, 3].map((item) => (
              <div className="flex items-start gap-4" key={item}>
                <Skeleton className="size-10 shrink-0 rounded-full" />
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex gap-2">
                    <Skeleton className="h-4 w-28" />
                    <Skeleton className="h-3 w-14" />
                  </div>
                  <Skeleton className="h-3 w-[82%]" />
                  <Skeleton className="h-3 w-[60%]" />
                </div>
              </div>
            ))}
          </div>
        ) : messages.length > 0 ? (
          messages.map((message) => (
            <MessageBubble
              key={message.id}
              messageId={message.id}
              author={message.sender}
              content={message.content || ""}
              time={formatDate(message.createdAt || "")}
              replyTo={message.replyTo}
              onReply={setReplyMsg}
              attachments={message.attachments}
            />
          ))
        ) : (
          <p className="py-6 text-center text-[14px] text-[#777587]">
            No messages yet. Say hello to get the conversation started.
          </p>
        )}

        <div ref={bottomRef} />
      </section>

      <MessageInput
        channelId={channel.id}
        channelName={channel.name}
        replyMsg={replyMsg}
        onReplyClear={() => setReplyMsg(null)}
      />
    </section>
  );
};
