import { useQueryClient } from "@tanstack/react-query";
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
  onToggleMembers?: () => void;
}

export const ChatWindow = ({ channel, loading = false, onToggleMembers }: Props) => {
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

  const channelName = channel?.name || "general-design";

  return (
    <main className="flex min-w-0 flex-1 flex-col bg-white">
      <ChannelHeader
        channel={channelName}
        description="Drop your work-in-progress, get instant feedback, and jam together."
        onToggleMembers={onToggleMembers}
      />
      <VideoGrid />

      <section
        ref={containerRef}
        aria-label="Messages list"
        className="flex-1 space-y-6 overflow-y-auto px-6 py-4 [scrollbar-color:#c7c4d8_transparent] [scrollbar-width:thin]"
      >
        <div className="flex items-center justify-between rounded-2xl bg-gradient-to-r from-[#eff4ff] via-[#f8f9ff] to-[#eff4ff] px-6 py-4 shadow-xs">
          <div className="space-y-1">
            <span className="text-[11px] leading-[14px] font-bold tracking-wider text-[#3525cd] uppercase">
              Community Space
            </span>
            <h1 className="text-[20px] leading-7 font-bold text-[#0b1c30]">
              Welcome to #{channelName}
            </h1>
            <p className="max-w-xl text-[14px] leading-[22px] text-[#464555]">
              This is the start of the design discussion for the Pingpong ecosystem. Be respectful,
              provide high-signal feedback, and push the craft forward.
            </p>
          </div>
          <button
            type="button"
            className="hidden items-center gap-1.5 rounded-full bg-white px-4 py-2 text-[14px] font-bold text-[#3525cd] shadow-sm transition-colors hover:bg-[#dce9ff] md:flex"
          >
            ? <span>Channel Guide</span>
          </button>
        </div>

        <div className="relative flex items-center justify-center">
          <div className="absolute inset-x-0 h-px bg-[#c7c4d8]/40" />
          <span className="relative rounded-full bg-white px-4 py-0.5 text-[12px] font-semibold text-[#777587] shadow-xs">
            Today
          </span>
        </div>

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
          <CommunityDemoMessages />
        )}

        <div className="flex items-center gap-2 px-2 py-1 text-[13px] italic text-[#464555]">
          <span className="flex gap-1">
            {[0, 1, 2].map((dot) => (
              <span
                key={dot}
                className="size-1.5 animate-bounce rounded-full bg-[#3525cd]"
                style={{ animationDelay: `${dot * 0.2}s` }}
              />
            ))}
          </span>
          <span>
            <strong className="text-[#0b1c30]">Elena Rostova</strong> and 1 other are typing...
          </span>
        </div>
        <div ref={bottomRef} />
      </section>

      <MessageInput
        channelId={channel?.id || ""}
        channelName={channelName}
        replyMsg={replyMsg}
        onReplyClear={() => setReplyMsg(null)}
      />
    </main>
  );
};

const CommunityDemoMessages = () => (
  <>
    <article className="group -mx-2 mt-6 flex items-start gap-4 rounded-2xl p-2 transition-colors hover:bg-[#eff4ff]/40">
      <img
        src="https://i.pravatar.cc/96?img=12"
        alt="Marcus Chen"
        className="mt-0.5 size-10 shrink-0 rounded-full object-cover"
      />
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex items-baseline gap-2">
          <span className="text-[16px] font-bold text-[#0b1c30]">Marcus Chen</span>
          <span className="rounded-md bg-[#e2dfff] px-1.5 text-[11px] font-bold text-[#0f0069]">
            CORE
          </span>
          <span className="text-[13px] text-[#777587]">10:14 AM</span>
        </div>
        <p className="text-[14px] leading-[22px] text-[#0b1c30]">
          Just shipped the new kinetic ripple tokens for Pingpong buttons! Check out the
          micro-interaction timing curve and live physics:
        </p>
        <div className="mt-2 space-y-4 rounded-2xl bg-[#eff4ff] p-4 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2 text-[14px] font-bold">
              <span className="size-3 rounded-full bg-[#fd6a49]" />
              Kinetic Spring Spec • V2.4
            </span>
            <span className="rounded-md bg-[#e5eeff] px-2 py-0.5 text-[11px] font-semibold text-[#464555]">
              tokens.motion.css
            </span>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="flex flex-col justify-between rounded-xl bg-white p-4 shadow-xs">
              <div>
                <span className="text-[11px] font-bold text-[#777587] uppercase">
                  Physics Sandbox
                </span>
                <p className="text-[13px] text-[#464555]">
                  Hover & click to test dynamic response curve
                </p>
              </div>
              <div className="flex items-center justify-center py-6">
                <button
                  type="button"
                  className="rounded-full bg-[#4f46e5] px-6 py-2.5 text-[16px] font-semibold text-white shadow-md transition-transform hover:scale-105 active:scale-95"
                >
                  ☝ Bounce Test
                </button>
              </div>
              <svg
                className="h-8 w-full overflow-visible"
                viewBox="0 0 200 40"
                aria-label="Spring response curve"
              >
                <path
                  d="M0,35 C40,35 60,5 90,5 C120,5 140,25 160,20 C180,15 190,20 200,20"
                  fill="none"
                  stroke="#4f46e5"
                  strokeLinecap="round"
                  strokeWidth="2.5"
                />
                <circle cx="90" cy="5" fill="#fd6a49" r="4" />
              </svg>
            </div>
            <div className="overflow-x-auto rounded-xl bg-[#213145] p-4 font-mono text-[11px] leading-[16px] text-[#c7c4d8]">
              <div className="font-bold text-[#6ffbbe]">{"// Motion Interpolation"}</div>
              <div>--spring-ping: cubic-bezier(0.34, 1.56, 0.64, 1);</div>
              <div>--duration-snap: 180ms;</div>
              <div>--scale-down: 0.96;</div>
              <div className="pt-2 text-[#c3c0ff]">.btn-pingpong:active {"{"}</div>
              <div className="pl-3 text-[#ffdad2]">transform: scale(var(--scale-down));</div>
              <div className="text-[#c3c0ff]">{"}"}</div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
            <span className="text-[#464555]">Active Tokens:</span>
            <span className="rounded-full bg-[#4f46e5] px-2 py-1 text-white">● #4F46E5 Indigo</span>
            <span className="rounded-full bg-[#fd6a49] px-2 py-1 text-white">● #FD6A49 Coral</span>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 pt-2">
          {["👍 14", "🔥 8", "🏓 5"].map((reaction) => (
            <button
              type="button"
              key={reaction}
              className="rounded-full bg-[#eff4ff] px-2.5 py-1 text-[12px] font-semibold text-[#464555] hover:bg-[#e5eeff]"
            >
              {reaction}
            </button>
          ))}
          <button type="button" className="rounded-full p-1 text-[#777587]">
            ☺
          </button>
        </div>
        <button
          type="button"
          className="flex items-center gap-2 pt-1 text-[13px] font-bold text-[#3525cd] hover:underline"
        >
          ↳　👩🏻‍🎨　4 replies{" "}
          <span className="font-normal text-[#777587]">• Last reply 3m ago by Elena R.</span>
        </button>
      </div>
    </article>

    <article className="group -mx-2 flex items-start gap-4 rounded-2xl p-2 transition-colors hover:bg-[#eff4ff]/40">
      <img
        src="https://i.pravatar.cc/96?img=47"
        alt="Sophia Lin"
        className="mt-0.5 size-10 shrink-0 rounded-full object-cover"
      />
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex items-baseline gap-2">
          <span className="text-[16px] font-bold">Sophia Lin</span>
          <span className="rounded-md bg-[#6ffbbe] px-1.5 text-[11px] font-bold text-[#002113]">
            MENTOR
          </span>
          <span className="text-[13px] text-[#777587]">10:22 AM</span>
        </div>
        <p className="text-[14px] leading-[22px]">
          Loving the spring physics on this! Jumping into the{" "}
          <span className="rounded bg-[#6ffbbe]/40 px-1.5 py-0.5 font-semibold text-[#005338]">
            🔊 #Lounge
          </span>{" "}
          voice room right now to walk through edge cases on mobile touch cancel.
        </p>
        <button
          type="button"
          className="rounded-full bg-[#eff4ff] px-2 py-0.5 text-[12px] font-semibold text-[#464555]"
        >
          🙌 3
        </button>
      </div>
    </article>
  </>
);
