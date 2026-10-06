import {
  CheckCheck,
  Code2,
  Image,
  Info,
  Mic,
  Paperclip,
  Phone,
  Search,
  Send,
  Settings2,
  Smile,
  Video,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import fallbackAvatar from "@/assets/avatar.png";
import { Skeleton } from "@/components/ui/skeleton";
import type { DirectMessage, DirectMessageUser } from "@/types/direct-message";

interface Props {
  participant?: DirectMessageUser;
  currentUserId: string;
  messages: DirectMessage[];
  isLoading: boolean;
  isSending: boolean;
  isTyping: boolean;
  onSend: (content: string) => void;
  onTyping: (typing: boolean) => void;
  onToggleDetails: () => void;
  onCompose: () => void;
}

const messageTime = (dateString: string) =>
  new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(
    new Date(dateString),
  );

const MessageHistorySkeleton = () => (
  <div aria-label="Loading messages" className="space-y-5" role="status">
    <span className="sr-only">Loading messages…</span>
    {["left", "right", "left", "right"].map((side, index) => (
      <div
        className={`flex items-end gap-2.5 ${side === "right" ? "justify-end" : ""}`}
        key={`${side}-${index}`}
      >
        {side === "left" && <Skeleton className="size-7 shrink-0 rounded-full" />}
        <div className={`space-y-2 ${side === "right" ? "flex flex-col items-end" : ""}`}>
          <Skeleton className="h-3 w-24" />
          <Skeleton
            className={`h-16 rounded-2xl ${side === "right" ? "w-56 bg-[#c3c0ff]" : "w-64"}`}
          />
        </div>
      </div>
    ))}
  </div>
);

const MessageRow = ({
  message,
  participant,
  currentUserId,
  onMediaLoad,
}: {
  message: DirectMessage;
  participant: DirectMessageUser;
  currentUserId: string;
  onMediaLoad: () => void;
}) => {
  const isMine = message.senderId === currentUserId;

  return (
    <div className={`flex max-w-xl items-end gap-2.5 ${isMine ? "ml-auto justify-end" : ""}`}>
      {!isMine && (
        <img
          src={message.sender.avatar || participant.avatar || fallbackAvatar}
          alt=""
          className="mb-1 size-7 shrink-0 rounded-full object-cover"
        />
      )}
      <div className={`flex min-w-0 flex-col gap-1 ${isMine ? "items-end" : "items-start"}`}>
        <span className="mx-1 text-[11px] leading-[14px] font-semibold text-[#464555]">
          {isMine ? "You" : message.sender.username} · {messageTime(message.createdAt)}
        </span>
        <div
          className={`rounded-2xl p-3.5 text-[14px] leading-[22px] shadow-sm ${
            isMine
              ? "rounded-br-sm bg-[#4f46e5] text-white shadow-md"
              : "rounded-bl-sm bg-[#eff4ff] text-[#0b1c30]"
          }`}
        >
          {message.deleted ? <em className="opacity-70">Message deleted</em> : message.content}
          {message.fileUrl && (
            <img
              src={message.fileUrl}
              alt="Shared attachment"
              onLoad={onMediaLoad}
              className="mt-2 max-h-72 rounded-xl object-contain"
            />
          )}
        </div>
        {!message.deleted && message.content?.toLowerCase().includes("token values") && (
          <div className="mt-1 w-80 rounded-2xl bg-white p-3.5 text-[#0b1c30] shadow-md">
            <div className="-mx-3.5 -mt-3.5 mb-2 flex items-center justify-between rounded-t-2xl bg-[#eff4ff]/50 p-3 pb-2">
              <span className="flex items-center gap-2 text-[16px] leading-6 font-bold">
                <Settings2 className="size-[18px] text-[#3525cd]" /> Kinetic Physics v2.4
              </span>
              <span className="rounded bg-[#e5eeff] px-2 py-0.5 text-[11px] leading-[14px] font-semibold text-[#464555]">
                Tokens
              </span>
            </div>
            <div className="space-y-2 text-[13px] leading-[18px]">
              {[
                ["spring-stiffness", "340"],
                ["spring-damping", "0.85"],
                ["mass", "1.12"],
              ].map(([name, value]) => (
                <div
                  key={name}
                  className="flex items-center justify-between rounded bg-[#eff4ff] p-1.5 font-mono"
                >
                  <span className="text-[#464555]">{name}</span>
                  <span className="font-semibold">{value}</span>
                </div>
              ))}
            </div>
            <div className="mt-2 flex items-center justify-between pt-2 text-[11px] leading-[14px] text-[#464555]">
              <span>Updated in Figma token studio</span>
              <button type="button" className="font-semibold text-[#3525cd] hover:underline">
                Inspect ↗
              </button>
            </div>
          </div>
        )}
        {isMine && (
          <span className="mr-1 flex items-center gap-1 text-[11px] leading-[14px] text-[#464555]">
            Delivered <CheckCheck className="size-3.5 text-[#3525cd]" />
          </span>
        )}
      </div>
    </div>
  );
};

export const ConversationStage = ({
  participant,
  currentUserId,
  messages,
  isLoading,
  isSending,
  isTyping,
  onSend,
  onTyping,
  onToggleDetails,
  onCompose,
}: Props) => {
  const [content, setContent] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const historyRef = useRef<HTMLElement>(null);
  const messageCount = messages.length;

  const scrollToBottom = useCallback(() => {
    requestAnimationFrame(() => {
      const history = historyRef.current;
      if (history) history.scrollTop = history.scrollHeight;
    });
  }, []);

  useEffect(() => {
    if (messageCount >= 0) scrollToBottom();
  }, [messageCount, scrollToBottom]);

  const send = () => {
    const value = content.trim();
    if (!value || isSending) return;
    onSend(value);
    setContent("");
    onTyping(false);
  };

  if (!participant && isLoading) {
    return (
      <main className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-2xl bg-white shadow-sm">
        <div className="flex h-16 items-center gap-3 border-b border-[#e5eeff] px-4">
          <Skeleton className="size-10 rounded-full" />
          <div className="space-y-2">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-3 w-20" />
          </div>
        </div>
        <div className="flex-1 p-5">
          <MessageHistorySkeleton />
        </div>
        <div className="p-3">
          <Skeleton className="h-20 w-full rounded-2xl" />
        </div>
      </main>
    );
  }

  if (!participant) {
    return (
      <main className="flex min-w-0 flex-1 items-center justify-center rounded-2xl bg-white shadow-sm">
        <div className="max-w-sm px-6 text-center">
          <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-[#e2dfff] text-[#3525cd]">
            <Send className="size-7" />
          </div>
          <h2 className="mt-4 text-[20px] leading-7 font-bold text-[#0b1c30]">Your messages</h2>
          <p className="mt-1 text-[14px] leading-[22px] text-[#777587]">
            Select a conversation to continue pinging.
          </p>
          <button
            type="button"
            onClick={onCompose}
            className="mt-4 rounded-full bg-[#4f46e5] px-5 py-2 text-[14px] font-semibold text-white shadow-sm hover:bg-[#3525cd]"
          >
            Start a message
          </button>
        </div>
      </main>
    );
  }

  const handle = `@${participant.username.toLowerCase().replace(/\s+/g, "_")}`;

  return (
    <main className="relative flex min-w-0 flex-1 flex-col overflow-hidden rounded-2xl bg-white shadow-sm">
      <div className="z-10 flex h-16 shrink-0 items-center justify-between bg-white/90 px-4 shadow-[0_1px_4px_rgba(0,0,0,0.02)] backdrop-blur-md">
        <div className="flex min-w-0 items-center gap-3">
          <span className="relative shrink-0">
            <img
              src={participant.avatar || fallbackAvatar}
              alt={participant.username}
              className="size-10 rounded-full object-cover"
            />
            <span className="absolute right-0 bottom-0 size-2.5 rounded-full bg-[#4edea3] ring-2 ring-white" />
          </span>
          <span className="flex min-w-0 flex-col">
            <span className="flex items-center gap-2">
              <h2 className="truncate text-[16px] leading-6 font-bold text-[#0b1c30]">
                {participant.username}
              </h2>
              <span className="rounded bg-[#eff4ff] px-1.5 py-0.5 text-[11px] leading-[14px] text-[#777587]">
                {handle}
              </span>
            </span>
            <span className="flex items-center gap-1.5 truncate text-[13px] leading-[18px] text-[#464555]">
              <span className="size-1.5 rounded-full bg-[#4edea3]" /> Active now
            </span>
          </span>
        </div>

        <div className="flex items-center gap-1 text-[#464555]">
          <button
            type="button"
            aria-label={`Start audio call with ${participant.username}`}
            className="flex rounded-full p-2 transition-colors hover:bg-[#eff4ff] hover:text-[#3525cd]"
          >
            <Phone className="size-5" />
          </button>
          <button
            type="button"
            aria-label={`Start video call with ${participant.username}`}
            className="flex items-center gap-1.5 rounded-full bg-[#e5eeff] px-3 py-1.5 text-[12px] leading-4 font-semibold text-[#0b1c30] shadow-sm transition-colors hover:bg-[#3525cd] hover:text-white"
          >
            <Video className="size-[18px]" />
            <span className="hidden sm:inline">Ping Call</span>
          </button>
          <span className="mx-1 h-4 w-px bg-[#dce9ff]" />
          <button
            type="button"
            aria-label="Search inside message history"
            className="flex rounded-full p-2 transition-colors hover:bg-[#eff4ff] hover:text-[#0b1c30]"
          >
            <Search className="size-5" />
          </button>
          <button
            type="button"
            onClick={onToggleDetails}
            aria-label="Toggle user details panel"
            className="flex rounded-full p-2 transition-colors hover:bg-[#eff4ff] hover:text-[#0b1c30]"
          >
            <Info className="size-5" />
          </button>
        </div>
      </div>

      <section
        ref={historyRef}
        className="flex-1 space-y-4 overflow-y-auto p-4 [scrollbar-color:#c7c4d8_transparent] [scrollbar-width:thin]"
      >
        <div className="my-2 flex items-center justify-center">
          <span className="rounded-full bg-[#eff4ff] px-3 py-1 text-[11px] leading-[14px] font-medium text-[#464555] shadow-sm">
            Today,{" "}
            {new Intl.DateTimeFormat(undefined, { month: "long", day: "numeric" }).format(
              new Date(),
            )}
          </span>
        </div>

        {isLoading && <MessageHistorySkeleton />}
        {!isLoading && messages.length === 0 && (
          <p className="py-8 text-center text-[13px] text-[#777587]">
            This is the beginning of your conversation with {participant.username}.
          </p>
        )}
        {messages.map((message) => (
          <MessageRow
            key={message.id}
            message={message}
            participant={participant}
            currentUserId={currentUserId}
            onMediaLoad={scrollToBottom}
          />
        ))}

        {isTyping && (
          <div className="ml-9 flex items-center gap-2 pt-1">
            <span className="flex items-center gap-1 rounded-full bg-[#eff4ff] px-3 py-1.5 shadow-sm">
              {[0, 1, 2].map((dot) => (
                <span
                  key={dot}
                  className="size-1.5 animate-bounce rounded-full bg-[#3525cd]"
                  style={{ animationDelay: `${dot * 0.2}s` }}
                />
              ))}
            </span>
            <span className="text-[11px] leading-[14px] text-[#464555]">
              {participant.username} is typing...
            </span>
          </div>
        )}
        <div ref={endRef} />
      </section>

      <div className="shrink-0 bg-white p-2">
        <div className="flex flex-col gap-2 rounded-2xl bg-[#eff4ff] p-2 shadow-inner">
          <textarea
            rows={2}
            value={content}
            onChange={(event) => {
              setContent(event.target.value);
              onTyping(Boolean(event.target.value));
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                send();
              }
            }}
            placeholder={`Message ${handle}... (Press Enter to send)`}
            className="w-full resize-none bg-transparent px-2 pt-1 text-[14px] leading-[22px] text-[#0b1c30] outline-none placeholder:text-[#777587]"
          />
          <div className="flex items-center justify-between pt-1">
            <div className="flex items-center gap-1 text-[#464555]">
              {[
                [Paperclip, "Add file attachment"],
                [Image, "Upload photo or image"],
                [Code2, "Insert code block"],
                [Mic, "Record voice note"],
                [Smile, "Add emoji reaction"],
              ].map(([Icon, label]) => (
                <button
                  type="button"
                  key={label as string}
                  aria-label={label as string}
                  className="rounded-lg p-1.5 transition-colors hover:bg-[#e5eeff] hover:text-[#0b1c30]"
                >
                  <Icon className="size-[19px]" />
                </button>
              ))}
              <button
                type="button"
                aria-label="Insert GIF animation"
                className="rounded bg-[#e5eeff] px-2 py-0.5 text-[11px] leading-[14px] font-bold hover:text-[#0b1c30]"
              >
                GIF
              </button>
            </div>
            <button
              type="button"
              onClick={send}
              disabled={!content.trim() || isSending}
              aria-label="Send message"
              className="flex items-center gap-1.5 rounded-xl bg-[#4f46e5] px-4 py-2 text-[16px] leading-6 font-bold text-white shadow-md transition-transform hover:scale-105 active:scale-95 disabled:cursor-not-allowed disabled:hover:scale-100"
            >
              <span>{isSending ? "Sending" : "Send"}</span>
              <Send className="size-[18px]" />
            </button>
          </div>
        </div>
      </div>
    </main>
  );
};
