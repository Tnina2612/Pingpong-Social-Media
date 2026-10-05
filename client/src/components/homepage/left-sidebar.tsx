import {
  BadgeCheck,
  Bookmark,
  ChevronRight,
  Heart,
  ListFilter,
  Mic,
  Users,
  Volume2,
} from "lucide-react";
import fallbackAvatar from "@/assets/avatar.png";
import { useAuthUser } from "@/hooks";

const navigation = [
  { label: "For You", icon: ListFilter, active: true },
  { label: "Following", icon: Users, count: "320" },
  { label: "Saved Bookmarks", icon: Bookmark },
  { label: "Liked Posts", icon: Heart },
];

const communities = [
  { emoji: "🎨", name: "Design Systems Lab", detail: "6 in Voice", live: true },
  { emoji: "⚡", name: "Indie Makers Club", detail: "3 new launches today", badge: "3" },
  { emoji: "🕹️", name: "Night Shift Gamers", detail: "Lobby opening at 10 PM" },
  { emoji: "🌌", name: "Generative AI Collective", detail: "Prompt jam ongoing" },
];

export const LeftSidebar = () => {
  const { user } = useAuthUser();
  const username = user?.username || "Julian Vance";
  const handle = `@${username.toLowerCase().replace(/\s+/g, "_")}`;

  return (
    <aside className="hidden h-full w-72 shrink-0 flex-col gap-4 overflow-y-auto overscroll-contain pb-6 pr-1 [scrollbar-color:#c7c4d8_transparent] [scrollbar-width:thin] lg:flex">
      <section className="rounded-xl bg-white p-4 shadow-sm">
        <div className="flex items-center gap-2">
          <div className="relative shrink-0">
            <img
              src={user?.avatar || fallbackAvatar}
              alt={username}
              className="size-12 rounded-full object-cover"
            />
            <span className="absolute right-0 bottom-0 size-3.5 rounded-full bg-[#006e4b] ring-2 ring-white" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1">
              <span className="truncate text-[16px] leading-6 font-semibold">{username}</span>
              <BadgeCheck className="size-4 shrink-0 fill-[#3525cd] text-white" />
            </div>
            <p className="truncate text-[13px] leading-[18px] text-[#777587]">{handle}</p>
          </div>
        </div>

        <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[#6ffbbe] px-2.5 py-1 text-[12px] leading-4 font-semibold text-[#002113]">
          <span className="size-1.5 animate-pulse rounded-full bg-[#005338]" />
          Available to drop in
        </div>

        <div className="mt-4 grid grid-cols-3 gap-1 rounded-lg bg-[#eff4ff] p-1 text-center">
          {[
            ["1.4k", "Pings"],
            ["842", "Circles"],
            ["98", "Rooms"],
          ].map(([value, label]) => (
            <div key={label} className="p-1">
              <span className="block text-[16px] leading-6 font-semibold">{value}</span>
              <span className="block text-[11px] leading-[14px] font-semibold tracking-wide text-[#777587]">
                {label}
              </span>
            </div>
          ))}
        </div>
      </section>

      <nav className="flex flex-col gap-0.5 rounded-xl bg-white p-2 shadow-sm">
        {navigation.map(({ label, icon: Icon, active, count }) => (
          <button
            type="button"
            key={label}
            className={`flex items-center justify-between rounded-lg px-3 py-2 text-left text-[16px] leading-6 font-semibold transition-colors ${
              active
                ? "bg-[#4f46e5] text-[#dad7ff]"
                : "text-[#464555] hover:bg-[#dce9ff] hover:text-[#0b1c30]"
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Icon className={`size-5 ${active ? "fill-current" : ""}`} />
              {label}
            </span>
            {active && <span className="size-2 rounded-full bg-[#fd6a49]" />}
            {count && (
              <span className="text-[11px] leading-[14px] font-semibold text-[#777587]">
                {count}
              </span>
            )}
          </button>
        ))}
      </nav>

      <section id="communities" className="rounded-xl bg-white p-4 shadow-sm">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-[12px] leading-4 font-semibold tracking-wider text-[#777587] uppercase">
            Your Communities
          </span>
          <button
            type="button"
            className="text-[11px] leading-[14px] font-semibold text-[#3525cd] hover:underline"
          >
            See All (9)
          </button>
        </div>

        <div className="flex flex-col gap-1">
          {communities.map((community) => (
            <button
              type="button"
              key={community.name}
              className="group flex items-center justify-between rounded-lg p-2 text-left transition-colors hover:bg-[#eff4ff]"
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <span className="shrink-0 text-lg">{community.emoji}</span>
                <span className="min-w-0">
                  <span className="block truncate text-[14px] leading-[22px] font-semibold group-hover:text-[#3525cd]">
                    {community.name}
                  </span>
                  <span
                    className={`flex items-center gap-1 truncate text-[11px] leading-[14px] font-semibold ${
                      community.live ? "text-[#005338]" : "text-[#777587]"
                    }`}
                  >
                    {community.live && <Volume2 className="size-[13px] animate-pulse" />}
                    {community.detail}
                  </span>
                </span>
              </span>
              {community.live && <span className="size-2.5 rounded-full bg-[#fd6a49]" />}
              {community.badge && (
                <span className="rounded-full bg-[#fd6a49] px-1.5 py-0.5 text-[11px] leading-[14px] font-bold text-white">
                  {community.badge}
                </span>
              )}
              {!community.live && !community.badge && (
                <ChevronRight className="size-[18px] text-[#777587]" />
              )}
            </button>
          ))}
        </div>

        <button
          type="button"
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-[#dce9ff] px-4 py-2.5 text-[16px] leading-6 font-semibold text-[#3525cd] transition-colors hover:bg-[#d3e4fe]"
        >
          <Mic className="size-5" />
          Start a Room
        </button>
      </section>
    </aside>
  );
};
