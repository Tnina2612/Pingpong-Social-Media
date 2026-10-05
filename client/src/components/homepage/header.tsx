import { MessageCircle, Search } from "lucide-react";
import { Link, NavLink } from "react-router-dom";
import fallbackAvatar from "@/assets/avatar.png";
import { useAuthUser } from "@/hooks";
import { NotificationsDropdown } from "./notifications-dropdown";

const navigation = [
  { label: "Feed", to: "/homepage", end: true },
  { label: "Communities", to: "/homepage#communities" },
  { label: "Messages", to: "/homepage/message" },
  { label: "Explore", to: "/homepage#explore" },
];

export const HomePageHeader = () => {
  const { user } = useAuthUser();

  return (
    <header className="fixed inset-x-0 top-0 z-50 bg-white/90 shadow-[0_1px_8px_rgba(0,0,0,0.04)] backdrop-blur-xl">
      <div className="flex h-16 w-full items-center justify-between gap-4 px-5">
        <Link to="/homepage" className="flex shrink-0 items-center gap-2 text-[#0b1c30]">
          <span className="relative flex size-8 items-center justify-center rounded-[10px] bg-[#4f46e5] text-white shadow-sm">
            <MessageCircle className="size-[19px]" strokeWidth={2.5} />
            <span className="absolute right-[7px] bottom-[7px] size-1.5 rounded-full bg-[#ffb4a3]" />
          </span>
          <span className="hidden text-[20px] leading-7 font-bold tracking-tight sm:inline-block">
            Pingpong
          </span>
        </Link>

        <div className="flex max-w-2xl flex-1 items-center justify-center gap-3 lg:gap-6">
          <label className="relative hidden min-w-0 max-w-sm flex-1 xl:block">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-[18px] -translate-y-1/2 text-[#777587]" />
            <input
              type="search"
              placeholder="Search people, communities, posts..."
              className="w-full rounded-full bg-[#eff4ff] py-1.5 pr-14 pl-9 text-[13px] leading-[18px] text-[#0b1c30] outline-none placeholder:text-[#777587] focus:bg-white focus:ring-2 focus:ring-[#3525cd]/20"
            />
            <kbd className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 rounded bg-white px-1.5 py-0.5 text-[11px] leading-[14px] font-semibold text-[#777587] shadow-sm">
              ⌘K
            </kbd>
          </label>

          <nav className="flex items-center gap-1" aria-label="Primary navigation">
            {navigation.map((item) => (
              <NavLink
                key={item.label}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `rounded-full px-3 py-1.5 text-[14px] leading-[22px] font-semibold transition-colors lg:px-4 ${
                    isActive && item.label === "Feed"
                      ? "bg-[#4f46e5] text-[#dad7ff]"
                      : "text-[#464555] hover:bg-[#dce9ff] hover:text-[#0b1c30]"
                  } ${item.label === "Communities" || item.label === "Explore" ? "hidden md:block" : ""}`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="flex shrink-0 items-center gap-1 text-[#464555] sm:gap-2">
          <Link
            to="/homepage/message"
            aria-label="Direct messages"
            className="flex rounded-full p-2 transition-colors hover:bg-[#dce9ff] hover:text-[#0b1c30]"
          >
            <MessageCircle className="size-5" />
          </Link>
          <NotificationsDropdown />
          <button
            type="button"
            aria-label="Open profile menu"
            className="relative ml-1 flex rounded-full outline-none focus:ring-2 focus:ring-[#3525cd]/40"
          >
            <img
              src={user?.avatar || fallbackAvatar}
              alt={user?.username ? `${user.username}'s profile` : "Profile"}
              className="size-8 rounded-full object-cover"
            />
            <span className="absolute right-0 bottom-0 size-2.5 rounded-full bg-[#005338] ring-2 ring-white" />
          </button>
        </div>
      </div>
    </header>
  );
};
