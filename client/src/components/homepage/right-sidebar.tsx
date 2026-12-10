import { MessageCircle, Sparkles, UsersRound } from "lucide-react";
import { Link } from "react-router-dom";
import fallbackAvatar from "@/assets/avatar.png";
import { Skeleton } from "@/components/ui/skeleton";
import {
  friendsPagePath,
  useFriends,
  useIncomingFriendRequests,
  useRespondToFriendRequest,
} from "@/services/friendships";
import { useCurrentUserProfile } from "@/services/profile";

const MAX_FRIENDS = 6;

const cardClass = "rounded-xl bg-white p-4 shadow-sm";

const FriendRequests = () => {
  const { data: requests = [] } = useIncomingFriendRequests();
  const { mutate: respond, isPending, variables } = useRespondToFriendRequest();

  if (requests.length === 0) return null;

  return (
    <section aria-labelledby="friend-requests" className={cardClass}>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-[16px] leading-6 font-bold" id="friend-requests">
          Friend Requests
        </h2>
        <Link
          aria-label={`See all ${requests.length} friend requests`}
          className="rounded-full bg-[#ffdad2] px-2 py-0.5 text-[11px] leading-[14px] font-bold text-[#ae3115] hover:bg-[#ffb4a3]"
          to={friendsPagePath("requests")}
        >
          {requests.length}
        </Link>
      </div>
      <ul className="flex flex-col gap-3">
        {requests.map((request) => {
          const busy = isPending && variables?.userId === request.id;
          return (
            <li className="flex items-start gap-2.5" key={request.id}>
              <Link className="shrink-0" to={`/homepage/profile/${request.id}`}>
                <img
                  alt=""
                  className="size-10 rounded-full object-cover"
                  src={request.avatar || fallbackAvatar}
                />
              </Link>
              <div className="min-w-0 flex-1">
                <Link
                  className="block truncate text-[14px] leading-[22px] font-semibold hover:text-[#3525cd]"
                  to={`/homepage/profile/${request.id}`}
                >
                  {request.username}
                </Link>
                <p className="text-[11px] leading-[14px] font-semibold text-[#777587]">
                  Wants to be friends
                </p>
                <div className="mt-2 flex items-center gap-2">
                  <button
                    aria-label={`Accept friend request from ${request.username}`}
                    className="min-h-8 flex-1 rounded-full bg-[#4f46e5] px-4 py-1 text-[12px] font-semibold text-white transition-colors hover:bg-[#3525cd] disabled:opacity-60"
                    disabled={busy}
                    onClick={() => respond({ userId: request.id, accept: true })}
                    type="button"
                  >
                    Accept
                  </button>
                  <button
                    aria-label={`Decline friend request from ${request.username}`}
                    className="min-h-8 rounded-full bg-[#eff4ff] px-3 py-1 text-[12px] font-semibold text-[#464555] transition-colors hover:bg-[#dce9ff] disabled:opacity-60"
                    disabled={busy}
                    onClick={() => respond({ userId: request.id, accept: false })}
                    type="button"
                  >
                    Decline
                  </button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
};

const Friends = () => {
  const { data: friends = [], isLoading } = useFriends();

  return (
    <section aria-labelledby="friends-heading" className={cardClass}>
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-[16px] leading-6 font-bold" id="friends-heading">
          Friends
        </h2>
        {friends.length > 0 && (
          <Link
            className="text-[11px] leading-[14px] font-semibold text-[#3525cd] hover:underline"
            to={friendsPagePath("friends")}
          >
            {friends.length > MAX_FRIENDS ? `See all (${friends.length})` : "Manage"}
          </Link>
        )}
      </div>

      {isLoading ? (
        <div className="space-y-2" role="status">
          <span className="sr-only">Loading friends…</span>
          {[0, 1, 2].map((item) => (
            <Skeleton className="h-10 w-full rounded-lg" key={item} />
          ))}
        </div>
      ) : friends.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-lg bg-[#eff4ff] p-4 text-center">
          <UsersRound aria-hidden="true" className="size-6 text-[#3525cd]" />
          <p className="text-[13px] leading-5 text-[#464555]">
            No friends yet. Open someone&apos;s profile from the feed to send a friend request.
          </p>
        </div>
      ) : (
        <ul className="flex flex-col gap-1">
          {friends.slice(0, MAX_FRIENDS).map((friend) => (
            <li
              className="group flex items-center justify-between rounded-lg p-2 transition-colors hover:bg-[#eff4ff]"
              key={friend.id}
            >
              <Link
                className="flex min-w-0 items-center gap-2.5"
                to={`/homepage/profile/${friend.id}`}
              >
                <img
                  alt=""
                  className="size-9 shrink-0 rounded-full object-cover"
                  src={friend.avatar || fallbackAvatar}
                />
                <span className="truncate text-[14px] leading-[22px] font-semibold group-hover:text-[#3525cd]">
                  {friend.username}
                </span>
              </Link>
              <Link
                aria-label={`Message ${friend.username}`}
                className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#e5eeff] text-[#464555] transition-colors hover:bg-[#dce9ff] hover:text-[#3525cd]"
                to={`/homepage/messages?userId=${friend.id}`}
              >
                <MessageCircle aria-hidden="true" className="size-4" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};

const Interests = () => {
  const { data: profile } = useCurrentUserProfile();
  const interests = profile?.selectedCategories ?? [];
  if (interests.length === 0) return null;

  return (
    <section aria-labelledby="interests-heading" className={cardClass}>
      <div className="mb-2 flex items-center gap-2">
        <Sparkles aria-hidden="true" className="size-[18px] text-[#3525cd]" />
        <h2 className="text-[16px] leading-6 font-bold" id="interests-heading">
          Your Interests
        </h2>
      </div>
      <p className="mb-3 text-[12px] leading-4 text-[#777587]">
        Your For You feed is tuned to these topics.
      </p>
      <ul className="flex flex-wrap gap-1.5">
        {interests.map((interest) => (
          <li
            className="rounded-full bg-[#eff4ff] px-2.5 py-1 text-[12px] leading-4 font-semibold text-[#3525cd] capitalize"
            key={interest}
          >
            {interest}
          </li>
        ))}
      </ul>
    </section>
  );
};

export const RightSidebar = () => (
  <aside className="hidden h-full w-80 shrink-0 flex-col gap-4 overflow-y-auto overscroll-contain pb-6 pr-1 [scrollbar-color:#c7c4d8_transparent] [scrollbar-width:thin] xl:flex">
    <FriendRequests />
    <Friends />
    <Interests />

    <footer className="px-2 pb-6 text-[11px] leading-5 font-semibold text-[#777587]">
      <nav aria-label="Legal and support" className="flex flex-wrap gap-x-3 gap-y-1">
        <Link className="transition-colors hover:text-[#3525cd]" to="/privacy-policy">
          Privacy Policy
        </Link>
        <Link className="transition-colors hover:text-[#3525cd]" to="/terms-of-service">
          Terms of Service
        </Link>
        <Link className="transition-colors hover:text-[#3525cd]" to="/support">
          Support
        </Link>
      </nav>
      <p className="mt-1">© 2026 Pingpong</p>
    </footer>
  </aside>
);
