import { Check, Loader2, Search, UserPlus, X } from "lucide-react";
import { useEffect, useId, useState } from "react";
import toast from "react-hot-toast";
import fallbackAvatar from "@/assets/avatar.png";
import { Skeleton } from "@/components/ui/skeleton";
import { useAddServerMember } from "@/services/chat";
import { useDirectMessageRecipients } from "@/services/direct-messages";
import { useFriends } from "@/services/friendships";
import type { ServerMember } from "@/types";

interface Props {
  serverId: string;
  members: ServerMember[];
  onClose: () => void;
}

interface Candidate {
  id: string;
  username: string;
  avatar?: string | null;
  bio?: string | null;
}

const MAX_RESULTS = 20;

/** Lets a moderator add people to a community: friends are suggested, anyone can be searched. */
export const AddMemberDialog = ({ serverId, members, onClose }: Props) => {
  const titleId = useId();
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const addMember = useAddServerMember(serverId);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query.trim()), 250);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  const isSearching = debouncedQuery.length > 0;
  const friends = useFriends();
  const search = useDirectMessageRecipients(debouncedQuery, isSearching);
  const source = isSearching ? search : friends;
  const candidates: Candidate[] = (source.data ?? []).slice(0, MAX_RESULTS);
  const memberIds = new Set(members.map((member) => member.user.id));

  const add = (candidate: Candidate) =>
    addMember.mutate(candidate.id, {
      onSuccess: () => toast.success(`Added ${candidate.username} to the community`),
    });

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-[#213145]/45 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        aria-labelledby={titleId}
        aria-modal="true"
        className="flex max-h-[min(640px,90dvh)] w-full max-w-md flex-col overflow-hidden rounded-3xl border border-white/70 bg-white shadow-[0_24px_80px_rgba(11,28,48,0.22)]"
        role="dialog"
      >
        <header className="flex items-start justify-between border-b border-[#dce9ff] px-6 py-5">
          <div className="flex gap-3.5">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-[#e2dfff] text-[#3525cd]">
              <UserPlus className="size-5" strokeWidth={2.5} />
            </span>
            <div>
              <h2
                className="text-[20px] leading-7 font-bold tracking-tight text-[#0b1c30]"
                id={titleId}
              >
                Add members
              </h2>
              <p className="mt-0.5 text-[13px] leading-[18px] text-[#777587]">
                People you add join right away and get a notification.
              </p>
            </div>
          </div>
          <button
            aria-label="Close add members dialog"
            className="-mt-1 -mr-1 rounded-full p-2 text-[#777587] transition-colors hover:bg-[#eff4ff] hover:text-[#0b1c30]"
            onClick={onClose}
            type="button"
          >
            <X className="size-5" />
          </button>
        </header>

        <div className="border-b border-[#dce9ff] px-6 py-4">
          <label className="relative block">
            <span className="sr-only">Search people by username</span>
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-[#777587]"
            />
            <input
              autoFocus
              className="w-full rounded-full bg-[#eff4ff] py-2.5 pr-4 pl-10 text-[14px] outline-none placeholder:text-[#777587] focus:ring-2 focus:ring-[#3525cd]/20"
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search people by username"
              type="search"
              value={query}
            />
          </label>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-3 py-3">
          <p className="px-3 pb-2 text-[11px] leading-[14px] font-bold tracking-wider text-[#777587] uppercase">
            {isSearching ? "Search results" : "Your friends"}
          </p>

          {source.isLoading ? (
            <div className="space-y-2 px-3" role="status">
              <span className="sr-only">Loading people…</span>
              {[0, 1, 2].map((item) => (
                <div className="flex items-center gap-3 py-1.5" key={item}>
                  <Skeleton className="size-10 rounded-full" />
                  <Skeleton className="h-4 w-32" />
                </div>
              ))}
            </div>
          ) : candidates.length === 0 ? (
            <p className="px-3 py-6 text-center text-[13px] leading-5 text-[#464555]">
              {isSearching
                ? `No one matches “${debouncedQuery}”.`
                : "Search for anyone by username to add them."}
            </p>
          ) : (
            <ul className="space-y-0.5">
              {candidates.map((candidate) => {
                const isMember = memberIds.has(candidate.id);
                const isAdding = addMember.isPending && addMember.variables === candidate.id;
                return (
                  <li
                    className="flex items-center gap-3 rounded-2xl px-3 py-2 hover:bg-[#f8f9ff]"
                    key={candidate.id}
                  >
                    <img
                      alt=""
                      className="size-10 shrink-0 rounded-full object-cover"
                      src={candidate.avatar || fallbackAvatar}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[14px] leading-5 font-semibold">
                        {candidate.username}
                      </span>
                      {candidate.bio && (
                        <span className="block truncate text-[12px] leading-4 text-[#777587]">
                          {candidate.bio}
                        </span>
                      )}
                    </span>
                    {isMember ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#e5eeff] px-3 py-1.5 text-[12px] font-semibold text-[#464555]">
                        <Check aria-hidden="true" className="size-3.5" /> Member
                      </span>
                    ) : (
                      <button
                        aria-label={`Add ${candidate.username} to the community`}
                        className="inline-flex min-h-8 items-center gap-1 rounded-full bg-[#4f46e5] px-3.5 py-1.5 text-[12px] font-semibold text-white shadow-sm transition-colors hover:bg-[#3525cd] disabled:opacity-60"
                        disabled={isAdding}
                        onClick={() => add(candidate)}
                        type="button"
                      >
                        {isAdding ? (
                          <Loader2 aria-hidden="true" className="size-3.5 animate-spin" />
                        ) : (
                          <UserPlus aria-hidden="true" className="size-3.5" />
                        )}
                        Add
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};
