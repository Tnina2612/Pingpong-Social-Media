import {
  CheckCheck,
  Image,
  ListFilter,
  Pin,
  Search,
  SlidersHorizontal,
  SquarePen,
} from "lucide-react";
import { useMemo, useState } from "react";
import fallbackAvatar from "@/assets/avatar.png";
import { Skeleton } from "@/components/ui/skeleton";
import type { DirectConversation, DirectMessageUser } from "@/types/direct-message";

interface Props {
  conversations: DirectConversation[];
  currentUserId: string;
  activeConversationId?: string;
  isLoading: boolean;
  onSelect: (conversationId: string) => void;
  onCompose: () => void;
}

const getParticipant = (conversation: DirectConversation, currentUserId: string) =>
  conversation.userOneId === currentUserId ? conversation.userTwo : conversation.userOne;

const conversationTime = (dateString?: string) => {
  if (!dateString) return "";
  const date = new Date(dateString);
  const now = new Date();
  if (date.toDateString() === now.toDateString()) {
    return new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(date);
  }
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(date);
};

const ParticipantAvatar = ({ participant }: { participant: DirectMessageUser }) => (
  <span className="relative shrink-0">
    <img
      src={participant.avatar || fallbackAvatar}
      alt={participant.username}
      className="size-11 rounded-full object-cover shadow-sm"
    />
    <span className="absolute right-0 bottom-0 size-3 rounded-full bg-[#4edea3] ring-2 ring-white" />
  </span>
);

export const ConversationSidebar = ({
  conversations,
  currentUserId,
  activeConversationId,
  isLoading,
  onSelect,
  onCompose,
}: Props) => {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All");

  const filteredConversations = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return conversations.filter((conversation) => {
      const participant = getParticipant(conversation, currentUserId);
      if (normalizedQuery && !participant.username.toLowerCase().includes(normalizedQuery))
        return false;
      if (filter === "Favorites") return false;
      if (filter === "Groups") return false;
      return true;
    });
  }, [conversations, currentUserId, filter, query]);

  return (
    <aside className="hidden w-80 shrink-0 flex-col overflow-hidden rounded-2xl bg-white shadow-sm lg:flex lg:w-[340px]">
      <div className="flex flex-col gap-2 bg-white/80 p-4 backdrop-blur-md">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1">
            <h1 className="text-[20px] leading-7 font-semibold text-[#0b1c30]">Direct Messages</h1>
            <span className="rounded-full bg-[#fd6a49] px-2 py-0.5 text-[11px] leading-[14px] font-semibold text-white shadow-sm">
              {conversations.length}
            </span>
          </div>
          <div className="flex items-center gap-1 text-[#464555]">
            <button
              type="button"
              onClick={onCompose}
              aria-label="Compose new direct message"
              className="flex size-8 items-center justify-center rounded-full transition-colors hover:bg-[#e5eeff] hover:text-[#0b1c30]"
            >
              <SquarePen className="size-[19px]" />
            </button>
            <button
              type="button"
              aria-label="Conversation settings"
              className="flex size-8 items-center justify-center rounded-full transition-colors hover:bg-[#e5eeff] hover:text-[#0b1c30]"
            >
              <ListFilter className="size-[19px]" />
            </button>
          </div>
        </div>

        <label className="relative block w-full">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-[18px] -translate-y-1/2 text-[#777587]" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search people & chats..."
            className="w-full rounded-xl bg-[#eff4ff] py-2 pr-12 pl-9 text-[13px] leading-[18px] text-[#0b1c30] shadow-sm outline-none placeholder:text-[#777587] focus:bg-white focus:ring-2 focus:ring-[#3525cd]/20"
          />
          <kbd className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 rounded bg-[#e5eeff] px-1.5 py-0.5 text-[11px] leading-[14px] font-semibold text-[#464555]">
            ⌘K
          </kbd>
        </label>

        <div className="flex items-center gap-1 overflow-x-auto pt-1 [scrollbar-width:none]">
          {["All", "Unread", "Favorites", "Groups"].map((item) => (
            <button
              type="button"
              key={item}
              onClick={() => setFilter(item)}
              className={`flex shrink-0 items-center gap-1 rounded-full px-3 py-1 text-[12px] leading-4 font-semibold transition-colors ${
                filter === item
                  ? "bg-[#4f46e5] text-white shadow-sm"
                  : "bg-[#eff4ff] text-[#464555] hover:bg-[#e5eeff] hover:text-[#0b1c30]"
              }`}
            >
              {item}
              {item === "Unread" && <span className="size-1.5 rounded-full bg-[#fd6a49]" />}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 space-y-1 overflow-y-auto px-2 py-2 [scrollbar-color:#c7c4d8_transparent] [scrollbar-width:thin]">
        {isLoading && (
          <div aria-label="Loading conversations" className="space-y-1" role="status">
            <span className="sr-only">Loading conversations…</span>
            {[0, 1, 2, 3, 4, 5].map((item) => (
              <div className="flex items-center gap-3 rounded-xl p-2.5" key={item}>
                <Skeleton className="size-11 shrink-0 rounded-full" />
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex justify-between gap-3">
                    <Skeleton className="h-4 w-28" />
                    <Skeleton className="h-3 w-10" />
                  </div>
                  <Skeleton className="h-3 w-[85%]" />
                </div>
              </div>
            ))}
          </div>
        )}
        {!isLoading && filteredConversations.length === 0 && (
          <div className="px-3 py-6 text-center text-[13px] text-[#777587]">
            <p>{query ? "No matching conversations" : "No direct messages yet"}</p>
            {!query && (
              <button
                type="button"
                onClick={onCompose}
                className="mt-3 rounded-full bg-[#4f46e5] px-4 py-2 font-semibold text-white shadow-sm hover:bg-[#3525cd]"
              >
                New message
              </button>
            )}
          </div>
        )}

        {filteredConversations.map((conversation, index) => {
          const participant = getParticipant(conversation, currentUserId);
          const latest = conversation.directMessages[0];
          const isActive = conversation.id === activeConversationId;

          return (
            <button
              type="button"
              key={conversation.id}
              onClick={() => onSelect(conversation.id)}
              className={`group flex w-full items-center gap-3 rounded-xl p-2.5 text-left transition-colors ${
                isActive ? "bg-[#dce9ff]" : "hover:bg-[#e5eeff]"
              }`}
            >
              <ParticipantAvatar participant={participant} />
              <span className="min-w-0 flex-1">
                <span className="mb-0.5 flex items-center justify-between gap-2">
                  <span className="truncate text-[16px] leading-6 font-semibold text-[#0b1c30]">
                    {participant.username}
                  </span>
                  <span
                    className={`shrink-0 text-[11px] leading-[14px] ${index === 2 ? "text-[#fd6a49]" : "text-[#464555]"}`}
                  >
                    {conversationTime(latest?.createdAt || conversation.createdAt)}
                  </span>
                </span>
                <span className="flex items-center gap-2">
                  <span className="min-w-0 flex-1 truncate text-[13px] leading-[18px] text-[#464555]">
                    {latest?.deleted
                      ? "Message deleted"
                      : latest?.content ||
                        (latest?.fileUrl ? "Shared an image" : "Start a conversation")}
                  </span>
                  {index === 1 ? (
                    <Pin className="size-3.5 shrink-0 text-[#777587]" />
                  ) : latest?.fileUrl ? (
                    <Image className="size-3.5 shrink-0 text-[#777587]" />
                  ) : (
                    <CheckCheck className="size-4 shrink-0 text-[#3525cd]" />
                  )}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-between bg-[#eff4ff] p-4">
        <span className="flex items-center gap-2 text-[12px] leading-4 font-medium text-[#0b1c30]">
          <span className="size-2.5 rounded-full bg-[#4edea3] shadow-sm" />
          Synced with Pingpong Cloud
        </span>
        <button
          type="button"
          aria-label="Direct message preferences"
          className="rounded-full p-1 text-[#464555] hover:text-[#0b1c30]"
        >
          <SlidersHorizontal className="size-4" />
        </button>
      </div>
    </aside>
  );
};
