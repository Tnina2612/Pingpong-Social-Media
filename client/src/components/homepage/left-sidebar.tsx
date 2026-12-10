import {
  ChevronRight,
  Compass,
  Home,
  MessageCircle,
  Plus,
  UserRound,
  UsersRound,
} from "lucide-react";
import { Link, NavLink } from "react-router-dom";
import fallbackAvatar from "@/assets/avatar.png";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuthUser } from "@/hooks";
import { useGetAllServer } from "@/services/chat";
import { useCurrentUserProfile } from "@/services/profile";

const navigation = [
  { label: "Feed", to: "/homepage", icon: Home, end: true },
  { label: "Communities", to: "/homepage/message", icon: Compass },
  { label: "Messages", to: "/homepage/messages", icon: MessageCircle },
  { label: "Friends", to: "/homepage/friends", icon: UsersRound },
  { label: "Profile", to: "/homepage/profile", icon: UserRound },
];

const MAX_COMMUNITIES = 5;

const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

export const LeftSidebar = () => {
  const user = useAuthUser((state) => state.user);
  const { data: profile, isLoading: profileLoading } = useCurrentUserProfile();
  const { data: servers = [], isLoading: serversLoading } = useGetAllServer();

  const username = profile?.username || user?.username || "";
  const avatar = profile?.avatar || user?.avatar || fallbackAvatar;
  const stats = [
    [profile?.stats.postCount ?? 0, "Posts"],
    [profile?.stats.friendCount ?? 0, "Friends"],
    [profile?.stats.communityCount ?? 0, "Communities"],
  ] as const;

  return (
    <aside className="hidden h-full w-72 shrink-0 flex-col gap-4 overflow-y-auto overscroll-contain pb-6 pr-1 [scrollbar-color:#c7c4d8_transparent] [scrollbar-width:thin] lg:flex">
      <section aria-label="Your profile" className="rounded-xl bg-white p-4 shadow-sm">
        <Link
          className="flex items-center gap-2 rounded-lg focus-visible:ring-2 focus-visible:ring-[#3525cd]/30 focus-visible:outline-none"
          to="/homepage/profile"
        >
          <img alt="" className="size-12 shrink-0 rounded-full object-cover" src={avatar} />
          <div className="min-w-0 flex-1">
            <span className="block truncate text-[16px] leading-6 font-semibold">{username}</span>
            <span className="block truncate text-[13px] leading-[18px] text-[#777587]">
              @{username}
            </span>
          </div>
        </Link>

        <dl className="mt-4 grid grid-cols-3 gap-1 rounded-lg bg-[#eff4ff] p-1 text-center">
          {stats.map(([value, label]) => (
            <div className="flex flex-col-reverse p-1" key={label}>
              <dt className="text-[11px] leading-[14px] font-semibold tracking-wide text-[#777587]">
                {label}
              </dt>
              <dd className="text-[16px] leading-6 font-semibold tabular-nums">
                {profileLoading ? <Skeleton className="mx-auto h-5 w-6" /> : value}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <nav
        aria-label="Sections"
        className="flex flex-col gap-0.5 rounded-xl bg-white p-2 shadow-sm"
      >
        {navigation.map(({ label, to, icon: Icon, end }) => (
          <NavLink
            className={({ isActive }) =>
              `flex items-center gap-2.5 rounded-lg px-3 py-2 text-[16px] leading-6 font-semibold transition-colors ${
                isActive
                  ? "bg-[#4f46e5] text-white"
                  : "text-[#464555] hover:bg-[#dce9ff] hover:text-[#0b1c30]"
              }`
            }
            end={end}
            key={label}
            to={to}
          >
            <Icon aria-hidden="true" className="size-5" />
            {label}
          </NavLink>
        ))}
      </nav>

      <section aria-labelledby="your-communities" className="rounded-xl bg-white p-4 shadow-sm">
        <div className="mb-2 flex items-center justify-between">
          <h2
            className="text-[12px] leading-4 font-semibold tracking-wider text-[#777587] uppercase"
            id="your-communities"
          >
            Your Communities
          </h2>
          {servers.length > MAX_COMMUNITIES && (
            <Link
              className="text-[11px] leading-[14px] font-semibold text-[#3525cd] hover:underline"
              to="/homepage/message"
            >
              See all ({servers.length})
            </Link>
          )}
        </div>

        {serversLoading ? (
          <div className="space-y-2" role="status">
            <span className="sr-only">Loading communities…</span>
            {[0, 1, 2].map((item) => (
              <Skeleton className="h-10 w-full rounded-lg" key={item} />
            ))}
          </div>
        ) : servers.length === 0 ? (
          <p className="rounded-lg bg-[#eff4ff] p-3 text-[13px] leading-5 text-[#464555]">
            You haven&apos;t joined a community yet. Create one to start chatting in channels.
          </p>
        ) : (
          <ul className="flex flex-col gap-1">
            {servers.slice(0, MAX_COMMUNITIES).map((server) => (
              <li key={server.id}>
                <Link
                  className="group flex items-center justify-between rounded-lg p-2 transition-colors hover:bg-[#eff4ff]"
                  to={`/homepage/message?server=${server.id}`}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    {server.iconUrl ? (
                      <img
                        alt=""
                        className="size-8 shrink-0 rounded-lg object-cover"
                        src={server.iconUrl}
                      />
                    ) : (
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#e5eeff] text-[12px] font-bold text-[#3525cd]">
                        {initialsOf(server.name)}
                      </span>
                    )}
                    <span className="truncate text-[14px] leading-[22px] font-semibold group-hover:text-[#3525cd]">
                      {server.name}
                    </span>
                  </span>
                  <ChevronRight
                    aria-hidden="true"
                    className="size-[18px] shrink-0 text-[#777587]"
                  />
                </Link>
              </li>
            ))}
          </ul>
        )}

        <Link
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-[#dce9ff] px-4 py-2.5 text-[15px] leading-6 font-semibold text-[#3525cd] transition-colors hover:bg-[#d3e4fe]"
          to="/homepage/message"
        >
          <Plus aria-hidden="true" className="size-5" />
          {servers.length === 0 ? "Create a community" : "Open communities"}
        </Link>
      </section>
    </aside>
  );
};
