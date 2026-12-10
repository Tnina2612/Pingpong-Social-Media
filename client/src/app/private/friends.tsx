import type { LucideIcon } from "lucide-react";
import {
  Ban,
  ChevronRight,
  Clock3,
  Info,
  MessageCircle,
  Search,
  Send,
  ShieldOff,
  UserMinus,
  UserRoundCheck,
  UsersRound,
} from "lucide-react";
import { type ReactNode, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import fallbackAvatar from "@/assets/avatar.png";
import { Skeleton } from "@/components/ui/skeleton";
import {
  FRIENDS_TABS,
  type FriendRequestSummary,
  type FriendSummary,
  type FriendsTab,
  useBlockedUsers,
  useBlockUser,
  useCancelFriendRequest,
  useFriends,
  useIncomingFriendRequests,
  useOutgoingFriendRequests,
  useRemoveFriend,
  useRespondToFriendRequest,
  useUnblockUser,
} from "@/services/friendships";
import { formatDate } from "@/utils";

type ListedPerson = FriendSummary & Partial<Pick<FriendRequestSummary, "requestedAt">>;

const isFriendsTab = (value: string | null): value is FriendsTab =>
  FRIENDS_TABS.includes(value as FriendsTab);

const primaryButton =
  "inline-flex min-h-9 items-center justify-center gap-1.5 rounded-full bg-[#4f46e5] px-4 py-1.5 text-[13px] font-semibold text-white shadow-sm transition-colors hover:bg-[#3525cd] disabled:cursor-not-allowed disabled:opacity-60";
const secondaryButton =
  "inline-flex min-h-9 items-center justify-center gap-1.5 rounded-full bg-[#eff4ff] px-3.5 py-1.5 text-[13px] font-semibold text-[#464555] transition-colors hover:bg-[#dce9ff] hover:text-[#0b1c30] disabled:cursor-not-allowed disabled:opacity-60";
const dangerButton =
  "inline-flex min-h-9 items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-semibold text-[#ba1a1a] transition-colors hover:bg-[#ffdad6] disabled:cursor-not-allowed disabled:opacity-60";

interface PersonCardProps {
  tab: FriendsTab;
  person: ListedPerson;
  highlighted: boolean;
  meta?: ReactNode;
  children: ReactNode;
}

const PersonCard = ({ tab, person, highlighted, meta, children }: PersonCardProps) => (
  <li
    className={`flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-sm transition-shadow sm:flex-row sm:items-center ${
      highlighted ? "ring-2 ring-[#4f46e5] ring-offset-2 ring-offset-[#f8f9ff]" : ""
    }`}
    id={`friends-${tab}-${person.id}`}
  >
    <Link
      className="group flex min-w-0 flex-1 items-center gap-3 rounded-xl focus-visible:ring-2 focus-visible:ring-[#3525cd]/30 focus-visible:outline-none"
      to={`/homepage/profile/${person.id}`}
    >
      <img
        alt=""
        className="size-12 shrink-0 rounded-full object-cover"
        src={person.avatar || fallbackAvatar}
      />
      <span className="min-w-0">
        <span className="block truncate text-[15px] leading-6 font-semibold group-hover:text-[#3525cd]">
          {person.username}
        </span>
        <span className="block truncate text-[13px] leading-[18px] text-[#777587]">
          {person.bio || `@${person.username}`}
        </span>
        {meta && (
          <span className="mt-0.5 flex items-center gap-1 text-[11px] leading-4 font-semibold text-[#777587]">
            {meta}
          </span>
        )}
      </span>
    </Link>
    <div className="flex shrink-0 flex-wrap items-center gap-2">{children}</div>
  </li>
);

const EmptyState = ({
  icon: Icon,
  title,
  body,
}: {
  icon: LucideIcon;
  title: string;
  body: ReactNode;
}) => (
  <div className="flex flex-col items-center gap-2 rounded-2xl bg-white px-6 py-12 text-center shadow-sm">
    <span className="flex size-12 items-center justify-center rounded-2xl bg-[#e2dfff] text-[#3525cd]">
      <Icon aria-hidden="true" className="size-6" />
    </span>
    <p className="mt-1 text-[16px] font-bold">{title}</p>
    <p className="max-w-sm text-[13px] leading-5 text-[#464555]">{body}</p>
  </div>
);

const ListSkeleton = () => (
  <div className="space-y-3" role="status">
    <span className="sr-only">Loading…</span>
    {[0, 1, 2].map((item) => (
      <div className="flex items-center gap-3 rounded-2xl bg-white p-4 shadow-sm" key={item}>
        <Skeleton className="size-12 shrink-0 rounded-full" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-3.5 w-40" />
          <Skeleton className="h-3 w-56" />
        </div>
      </div>
    ))}
  </div>
);

/** Shown when a notification links to a request or friendship that no longer exists. */
const StaleLinkNotice = ({ tab, userId }: { tab: FriendsTab; userId: string }) => (
  <div
    className="flex items-start gap-3 rounded-2xl border border-[#dce9ff] bg-[#eff4ff] p-4 text-[13px] leading-5 text-[#464555]"
    role="status"
  >
    <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-[#3525cd]" />
    <p>
      {tab === "requests"
        ? "That friend request is no longer pending. It may have been accepted, declined, or canceled."
        : "This person is no longer in this list."}{" "}
      <Link
        className="font-semibold text-[#3525cd] hover:underline"
        to={`/homepage/profile/${userId}`}
      >
        View their profile
      </Link>
    </p>
  </div>
);

export const FriendsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedTab = searchParams.get("tab");
  const activeTab: FriendsTab = isFriendsTab(requestedTab) ? requestedTab : "friends";
  const highlightedUserId = searchParams.get("user");
  const [query, setQuery] = useState("");

  const friends = useFriends();
  const incoming = useIncomingFriendRequests();
  const outgoing = useOutgoingFriendRequests();
  const blocked = useBlockedUsers();

  const respond = useRespondToFriendRequest();
  const cancelRequest = useCancelFriendRequest();
  const removeFriend = useRemoveFriend();
  const blockUser = useBlockUser();
  const unblockUser = useUnblockUser();

  const lists = { friends, requests: incoming, sent: outgoing, blocked } as const;
  const activeList = lists[activeTab];
  const people: ListedPerson[] = activeList.data ?? [];

  const normalizedQuery = query.trim().toLowerCase();
  const visiblePeople = useMemo(
    () =>
      normalizedQuery
        ? people.filter((person) => person.username.toLowerCase().includes(normalizedQuery))
        : people,
    [people, normalizedQuery],
  );

  const highlightedIsListed = Boolean(
    highlightedUserId && people.some((person) => person.id === highlightedUserId),
  );
  const showStaleNotice = Boolean(
    highlightedUserId && activeList.isSuccess && !highlightedIsListed,
  );

  // Bring the person a notification pointed at into view once their card has rendered.
  useEffect(() => {
    if (!highlightedUserId || !highlightedIsListed) return;
    document
      .getElementById(`friends-${activeTab}-${highlightedUserId}`)
      ?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [activeTab, highlightedUserId, highlightedIsListed]);

  const selectTab = (tab: FriendsTab) => {
    setQuery("");
    setSearchParams({ tab }, { replace: true });
  };

  const tabs: { id: FriendsTab; label: string; count?: number; alert?: boolean }[] = [
    { id: "friends", label: "Friends", count: friends.data?.length },
    { id: "requests", label: "Requests", count: incoming.data?.length, alert: true },
    { id: "sent", label: "Sent", count: outgoing.data?.length },
    { id: "blocked", label: "Blocked", count: blocked.data?.length },
  ];

  const busyFor = (userId: string) =>
    (respond.isPending && respond.variables?.userId === userId) ||
    (cancelRequest.isPending && cancelRequest.variables === userId) ||
    (removeFriend.isPending && removeFriend.variables === userId) ||
    (blockUser.isPending && blockUser.variables === userId) ||
    (unblockUser.isPending && unblockUser.variables === userId);

  const renderActions = (person: ListedPerson) => {
    const busy = busyFor(person.id);
    switch (activeTab) {
      case "friends":
        return (
          <>
            <Link className={primaryButton} to={`/homepage/messages?userId=${person.id}`}>
              <MessageCircle aria-hidden="true" className="size-4" /> Message
            </Link>
            <button
              aria-label={`Remove ${person.username} from friends`}
              className={secondaryButton}
              disabled={busy}
              onClick={() => {
                if (window.confirm(`Remove ${person.username} from your friends?`)) {
                  removeFriend.mutate(person.id);
                }
              }}
              type="button"
            >
              <UserMinus aria-hidden="true" className="size-4" /> Remove
            </button>
            <button
              aria-label={`Block ${person.username}`}
              className={dangerButton}
              disabled={busy}
              onClick={() => {
                if (
                  window.confirm(
                    `Block ${person.username}? This also removes them from your friends.`,
                  )
                ) {
                  blockUser.mutate(person.id);
                }
              }}
              type="button"
            >
              <Ban aria-hidden="true" className="size-4" /> Block
            </button>
          </>
        );
      case "requests":
        return (
          <>
            <button
              aria-label={`Accept friend request from ${person.username}`}
              className={primaryButton}
              disabled={busy}
              onClick={() => respond.mutate({ userId: person.id, accept: true })}
              type="button"
            >
              <UserRoundCheck aria-hidden="true" className="size-4" /> Accept
            </button>
            <button
              aria-label={`Decline friend request from ${person.username}`}
              className={secondaryButton}
              disabled={busy}
              onClick={() => respond.mutate({ userId: person.id, accept: false })}
              type="button"
            >
              Decline
            </button>
          </>
        );
      case "sent":
        return (
          <button
            aria-label={`Cancel friend request to ${person.username}`}
            className={secondaryButton}
            disabled={busy}
            onClick={() => cancelRequest.mutate(person.id)}
            type="button"
          >
            Cancel request
          </button>
        );
      case "blocked":
        return (
          <button
            aria-label={`Unblock ${person.username}`}
            className={secondaryButton}
            disabled={busy}
            onClick={() => {
              if (window.confirm(`Unblock ${person.username}?`)) unblockUser.mutate(person.id);
            }}
            type="button"
          >
            <ShieldOff aria-hidden="true" className="size-4" /> Unblock
          </button>
        );
    }
  };

  const metaFor = ({ requestedAt }: ListedPerson) => {
    if (!requestedAt || (activeTab !== "requests" && activeTab !== "sent")) return undefined;
    return (
      <>
        <Clock3 aria-hidden="true" className="size-3" />
        {activeTab === "requests" ? "Received" : "Sent"} {formatDate(requestedAt)}
      </>
    );
  };

  const emptyStates: Record<FriendsTab, { icon: LucideIcon; title: string; body: ReactNode }> = {
    friends: {
      icon: UsersRound,
      title: "No friends yet",
      body: (
        <>
          Open someone&apos;s profile from the{" "}
          <Link className="font-semibold text-[#3525cd] hover:underline" to="/homepage">
            feed
          </Link>{" "}
          and send a friend request.
        </>
      ),
    },
    requests: {
      icon: UserRoundCheck,
      title: "No pending requests",
      body: "When someone sends you a friend request, it shows up here.",
    },
    sent: {
      icon: Send,
      title: "No sent requests",
      body: "Requests you send stay here until the other person responds.",
    },
    blocked: {
      icon: ShieldOff,
      title: "You haven't blocked anyone",
      body: "People you block can't send you friend requests.",
    },
  };

  return (
    <div className="h-full overflow-y-auto overscroll-contain bg-[#f8f9ff] [scrollbar-color:#c7c4d8_transparent] [scrollbar-width:thin]">
      <div className="relative mx-auto w-full max-w-3xl px-4 py-6 sm:px-5 lg:px-8">
        <div className="pointer-events-none absolute top-0 right-1/4 -z-0 size-72 rounded-full bg-[#e2dfff]/40 blur-3xl" />

        <header className="relative z-10 mb-5">
          <nav className="flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.08em] text-[#777587] uppercase">
            <span>People</span>
            <ChevronRight className="size-3.5" />
            <span className="font-bold text-[#3525cd]">Friends</span>
          </nav>
          <h1 className="mt-1 text-[28px] leading-9 font-bold tracking-[-0.02em] sm:text-[32px] sm:leading-10">
            Friends
          </h1>
          <p className="mt-1.5 text-[14px] leading-[22px] text-[#464555]">
            See who you&apos;re connected with, answer friend requests, and manage who can reach
            you.
          </p>
        </header>

        <div
          aria-label="Friend lists"
          className="relative z-10 mb-4 flex gap-1 overflow-x-auto rounded-2xl bg-white p-1.5 shadow-sm [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          role="tablist"
        >
          {tabs.map(({ id, label, count, alert }) => {
            const selected = activeTab === id;
            return (
              <button
                aria-controls="friends-panel"
                aria-selected={selected}
                className={`flex flex-1 shrink-0 items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-[14px] font-semibold whitespace-nowrap transition-colors ${
                  selected
                    ? "bg-[#4f46e5] text-white shadow-sm"
                    : "text-[#464555] hover:bg-[#eff4ff] hover:text-[#0b1c30]"
                }`}
                key={id}
                onClick={() => selectTab(id)}
                role="tab"
                type="button"
              >
                {label}
                {count !== undefined && count > 0 && (
                  <span
                    className={`rounded-full px-1.5 text-[11px] leading-[18px] tabular-nums ${
                      selected
                        ? "bg-white/20 text-white"
                        : alert
                          ? "bg-[#ffdad2] text-[#ae3115]"
                          : "bg-[#e5eeff] text-[#464555]"
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <section className="relative z-10 space-y-3" id="friends-panel" role="tabpanel">
          {showStaleNotice && highlightedUserId && (
            <StaleLinkNotice tab={activeTab} userId={highlightedUserId} />
          )}

          {people.length > 5 && (
            <label className="relative block">
              <span className="sr-only">Search this list</span>
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-[#777587]"
              />
              <input
                className="w-full rounded-full bg-white py-2.5 pr-4 pl-10 text-[14px] shadow-sm outline-none placeholder:text-[#777587] focus:ring-2 focus:ring-[#3525cd]/20"
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search by name"
                type="search"
                value={query}
              />
            </label>
          )}

          {activeList.isLoading ? (
            <ListSkeleton />
          ) : activeList.isError ? (
            <EmptyState
              body="Check your connection and try again."
              icon={Info}
              title="Couldn't load this list"
            />
          ) : people.length === 0 ? (
            <EmptyState {...emptyStates[activeTab]} />
          ) : visiblePeople.length === 0 ? (
            <p className="rounded-2xl bg-white p-6 text-center text-[13px] text-[#464555] shadow-sm">
              No one matches “{query.trim()}”.
            </p>
          ) : (
            <ul className="space-y-3">
              {visiblePeople.map((person) => (
                <PersonCard
                  highlighted={person.id === highlightedUserId}
                  key={person.id}
                  meta={metaFor(person)}
                  person={person}
                  tab={activeTab}
                >
                  {renderActions(person)}
                </PersonCard>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};
