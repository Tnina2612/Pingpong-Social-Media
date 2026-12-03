import { ArrowLeft, CheckCheck, Info, Send } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import fallbackAvatar from "@/assets/avatar.png";
import { Skeleton } from "@/components/ui/skeleton";
import type { DirectMessage, DirectMessageUser } from "@/types/direct-message";

interface Props {
  participant?: DirectMessageUser;
  currentUserId: string;
  messages: DirectMessage[];
  isLoading: boolean;
  /** Older messages exist beyond the loaded pages. */
  hasEarlierMessages: boolean;
  isLoadingEarlier: boolean;
  onLoadEarlier: () => void;
  isSending: boolean;
  isTyping: boolean;
  onSend: (content: string) => void;
  onTyping: (typing: boolean) => void;
  onToggleDetails: () => void;
  onCompose: () => void;
  /** Returns to the conversation list on small screens. */
  onBack: () => void;
  /** Below the lg breakpoint only one pane is shown at a time. */
  mobileVisible: boolean;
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
        {isMine && (
          <span className="mr-1 flex items-center gap-1 text-[11px] leading-[14px] text-[#464555]">
            Sent <CheckCheck aria-hidden="true" className="size-3.5 text-[#3525cd]" />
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
  hasEarlierMessages,
  isLoadingEarlier,
  onLoadEarlier,
  isSending,
  isTyping,
  onSend,
  onTyping,
  onToggleDetails,
  onCompose,
  onBack,
  mobileVisible,
}: Props) => {
  const [content, setContent] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const historyRef = useRef<HTMLElement>(null);
  // Whether the reader is at the bottom; media loading only keeps them pinned there.
  const pinnedToBottomRef = useRef(true);
  // Scroll geometry captured before earlier messages are prepended.
  const prependAnchorRef = useRef<{ height: number; top: number } | null>(null);
  const newestMessageId = messages.at(-1)?.id;
  const oldestMessageId = messages[0]?.id;

  const scrollToBottom = useCallback(() => {
    requestAnimationFrame(() => {
      const history = historyRef.current;
      if (history) history.scrollTop = history.scrollHeight;
    });
  }, []);

  const keepPinnedToBottom = useCallback(() => {
    if (pinnedToBottomRef.current) scrollToBottom();
  }, [scrollToBottom]);

  const trackPinnedState = () => {
    const history = historyRef.current;
    if (!history) return;
    pinnedToBottomRef.current =
      history.scrollHeight - history.scrollTop - history.clientHeight < 80;
  };

  // Follow new messages (and the first load of a conversation), not prepended history.
  useEffect(() => {
    if (newestMessageId !== undefined) {
      pinnedToBottomRef.current = true;
      scrollToBottom();
    }
  }, [newestMessageId, scrollToBottom]);

  // After earlier messages are prepended, keep the previously visible message in place.
  useLayoutEffect(() => {
    const anchor = prependAnchorRef.current;
    const history = historyRef.current;
    if (!anchor || !history || oldestMessageId === undefined) return;
    history.scrollTop = history.scrollHeight - anchor.height + anchor.top;
    prependAnchorRef.current = null;
  }, [oldestMessageId]);

  const loadEarlier = () => {
    const history = historyRef.current;
    if (history)
      prependAnchorRef.current = { height: history.scrollHeight, top: history.scrollTop };
    onLoadEarlier();
  };

  const send = () => {
    const value = content.trim();
    if (!value || isSending) return;
    onSend(value);
    setContent("");
    onTyping(false);
  };

  if (!participant && isLoading) {
    return (
      <section
        className={`${mobileVisible ? "flex" : "hidden"} min-w-0 flex-1 flex-col overflow-hidden rounded-2xl bg-white shadow-sm lg:flex`}
      >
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
      </section>
    );
  }

  if (!participant) {
    return (
      <section
        className={`${mobileVisible ? "flex" : "hidden"} min-w-0 flex-1 items-center justify-center rounded-2xl bg-white shadow-sm lg:flex`}
      >
        <div className="max-w-sm px-6 text-center">
          <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-[#e2dfff] text-[#3525cd]">
            <Send className="size-7" />
          </div>
          <h2 className="mt-4 text-[20px] leading-7 font-bold text-[#0b1c30]">Your messages</h2>
          <p className="mt-1 text-[14px] leading-[22px] text-[#777587]">
            Select a conversation or start a new one.
          </p>
          <button
            type="button"
            onClick={onCompose}
            className="mt-4 rounded-full bg-[#4f46e5] px-5 py-2 text-[14px] font-semibold text-white shadow-sm hover:bg-[#3525cd]"
          >
            Start a message
          </button>
        </div>
      </section>
    );
  }

  const handle = `@${participant.username.toLowerCase().replace(/\s+/g, "_")}`;

  return (
    <section
      className={`${mobileVisible ? "flex" : "hidden"} relative min-w-0 flex-1 flex-col overflow-hidden rounded-2xl bg-white shadow-sm lg:flex`}
    >
      <div className="z-10 flex h-16 shrink-0 items-center justify-between bg-white/90 px-2 shadow-[0_1px_4px_rgba(0,0,0,0.02)] backdrop-blur-md sm:px-4">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to conversations"
            className="flex size-10 shrink-0 items-center justify-center rounded-full text-[#464555] transition-colors hover:bg-[#eff4ff] lg:hidden"
          >
            <ArrowLeft className="size-5" />
          </button>
          <Link
            to={`/homepage/profile/${participant.id}`}
            className="flex min-w-0 items-center gap-3 rounded-xl"
          >
            <img
              src={participant.avatar || fallbackAvatar}
              alt=""
              className="size-10 shrink-0 rounded-full object-cover"
            />
            <span className="flex min-w-0 flex-col">
              <h2 className="truncate text-[16px] leading-6 font-bold text-[#0b1c30]">
                {participant.username}
              </h2>
              <span className="truncate text-[12px] leading-4 text-[#777587]">{handle}</span>
            </span>
          </Link>
        </div>

        <div className="flex items-center gap-1 text-[#464555]">
          <button
            type="button"
            onClick={onToggleDetails}
            aria-label="Toggle contact details"
            className="hidden rounded-full p-2 transition-colors hover:bg-[#eff4ff] hover:text-[#0b1c30] xl:flex"
          >
            <Info className="size-5" />
          </button>
        </div>
      </div>

      <section
        ref={historyRef}
        onScroll={trackPinnedState}
        className="flex-1 space-y-4 overflow-y-auto p-4 [scrollbar-color:#c7c4d8_transparent] [scrollbar-width:thin]"
      >
        {isLoading && <MessageHistorySkeleton />}
        {!isLoading && hasEarlierMessages && (
          <div className="flex justify-center">
            <button
              type="button"
              onClick={loadEarlier}
              disabled={isLoadingEarlier}
              className="rounded-full border border-[#c7c4d8] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#3525cd] transition-colors hover:bg-[#eff4ff] focus-visible:ring-2 focus-visible:ring-[#3525cd] focus-visible:outline-none disabled:cursor-wait disabled:opacity-60"
            >
              {isLoadingEarlier ? "Loading earlier messages…" : "Load earlier messages"}
            </button>
          </div>
        )}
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
            onMediaLoad={keepPinnedToBottom}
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
            aria-label={`Message ${participant.username}`}
            placeholder={`Message ${handle}...`}
            className="w-full resize-none bg-transparent px-2 pt-1 text-[14px] leading-[22px] text-[#0b1c30] outline-none placeholder:text-[#777587]"
          />
          <div className="flex items-center justify-between pt-1">
            <p className="px-2 text-[11px] leading-[14px] text-[#777587]">
              <kbd className="font-semibold">Enter</kbd> to send ·{" "}
              <kbd className="font-semibold">Shift + Enter</kbd> for a new line
            </p>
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
    </section>
  );
};
