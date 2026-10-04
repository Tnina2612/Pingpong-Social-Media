import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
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
}

export const ChatWindow = ({ channel }: Props) => {
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage } = useGetMessages(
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
    const prevHeight = container.scrollHeight;
    await fetchNextPage();

    requestAnimationFrame(() => {
      const newHeight = container.scrollHeight;
      container.scrollTop = newHeight - prevHeight;
    });
  }, [fetchNextPage]);

  const isNearBottom = useCallback(() => {
    const container = containerRef.current;
    if (!container) return false;
    const threshold = 100;
    return container.scrollHeight - container.scrollTop - container.clientHeight < threshold;
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const handleScroll = () => {
      if (container.scrollTop < 50 && hasNextPage && !isFetchingNextPage) {
        loadMore();
      }
    };
    container.addEventListener("scroll", handleScroll);

    return () => {
      container.removeEventListener("scroll", handleScroll);
    };
  }, [hasNextPage, isFetchingNextPage, loadMore]);

  useEffect(() => {
    if (firstLoad.current && messages.length > 0) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
      firstLoad.current = false;
    }
  }, [messages.length]);

  useEffect(() => {
    if (channel?.id) {
      firstLoad.current = true;
    }
  }, [channel?.id]);

  useEffect(() => {
    if (!socket || !channel?.id) return;

    const join = () => {
      console.log("🔥 joining", channel.id);
      socket.emit("join-channel", { channelId: channel.id });
    };

    if (socket.connected) {
      join();
    } else {
      socket.once("connect", join);
    }

    return () => {
      socket.emit("leave-channel", { channelId: channel.id });
    };
  }, [socket, channel?.id]);

  useEffect(() => {
    if (!socket || !channel?.id) return;

    const handleNewMessage = (msg: any) => {
      const shouldScroll = isNearBottom();
      queryClient.setQueryData(["getmessages", channel.id], (oldData: any) => {
        if (!oldData) return oldData;

        return {
          ...oldData,
          pages: oldData.pages.map((page: any, index: number) =>
            index === oldData.pages.length - 1 ? [...page, msg] : page,
          ),
        };
      });

      if (shouldScroll) {
        requestAnimationFrame(() => {
          bottomRef.current?.scrollIntoView({ behavior: "smooth" });
        });
      }
    };
    socket.on("send-message", handleNewMessage);
    return () => {
      socket.off("send-message", handleNewMessage);
    };
  }, [socket, channel?.id, isNearBottom, queryClient.setQueryData]);

  useEffect(() => {
    if (!socket || !channel?.id) return;

    const handleUpdate = (updatedMsg: any) => {
      queryClient.setQueryData(["getmessages", channel.id], (oldData: any) => {
        if (!oldData) return oldData;

        return {
          ...oldData,
          pages: oldData.pages.map((page: any) =>
            page.map((msg: any) => (msg.id === updatedMsg.id ? updatedMsg : msg)),
          ),
        };
      });
    };

    socket.on("update-message", handleUpdate);

    return () => {
      socket.off("update-message", handleUpdate);
    };
  }, [socket, channel?.id, queryClient.setQueryData]);

  useEffect(() => {
    if (!socket || !channel?.id) return;

    const handleDelete = ({ id }: { id: string }) => {
      queryClient.setQueryData(["getmessages", channel.id], (oldData: any) => {
        if (!oldData) return oldData;

        return {
          ...oldData,
          pages: oldData.pages.map((page: any) =>
            page.map((msg: any) => (msg.id === id ? { ...msg, deleted: true } : msg)),
          ),
        };
      });
    };

    socket.on("delete-message", handleDelete);

    return () => {
      socket.off("delete-message", handleDelete);
    };
  }, [socket, channel?.id, queryClient.setQueryData]);

  return (
    <div className="flex-1 flex flex-col min-w-0">
      <ChannelHeader
        channel={channel?.name || "Not found channel"}
        description="Design discussion for the new dashboard"
      />

      <VideoGrid />

      {/* Messages */}
      <div className="flex-1 overflow-y-auto pt-2" ref={containerRef}>
        {/* <DateDivider date="Today, October 24" /> */}
        {messages.map((msg) => (
          <MessageBubble
            key={msg.id}
            messageId={msg.id}
            author={msg.sender}
            content={msg.content || ""}
            time={formatDate(msg.createdAt || "")}
            replyTo={msg.replyTo}
            onReply={setReplyMsg}
            attachments={msg.attachments}
          />
        ))}

        {/* <AISummaryCard /> */}
        <div ref={bottomRef} />
      </div>

      <MessageInput
        channelId={channel?.id || ""}
        replyMsg={replyMsg}
        onReplyClear={() => setReplyMsg(null)}
      />
    </div>
  );
};
