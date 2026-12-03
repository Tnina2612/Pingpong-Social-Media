import { Compass, Home, MessageCircle, Plus, UserRound } from "lucide-react";
import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { BrandMark } from "@/components/ui/brand-mark";
import CreatePostModal from "./create-post-modal";
import { HeaderSearch } from "./header-search";
import { NotificationsDropdown } from "./notifications-dropdown";
import { ProfileDropdown } from "./profile-dropdown";

const navigation = [
  { label: "Feed", to: "/homepage", end: true },
  { label: "Communities", to: "/homepage/message" },
  { label: "Messages", to: "/homepage/messages" },
  { label: "Settings", to: "/homepage/settings" },
];

const mobileNavigation = [
  { label: "Feed", to: "/homepage", icon: Home, end: true },
  { label: "Communities", to: "/homepage/message", icon: Compass },
  { label: "Messages", to: "/homepage/messages", icon: MessageCircle },
  { label: "Profile", to: "/homepage/profile", icon: UserRound },
];

const mobileLinkClass = ({ isActive }: { isActive: boolean }) =>
  `flex min-h-12 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-semibold transition-colors ${
    isActive ? "text-[#3525cd]" : "text-[#777587] hover:text-[#0b1c30]"
  }`;

export const HomePageHeader = () => {
  const [composerOpen, setComposerOpen] = useState(false);

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-50 bg-white/90 shadow-[0_1px_8px_rgba(0,0,0,0.04)] backdrop-blur-xl">
        <div className="flex h-16 w-full items-center justify-between gap-4 px-4 sm:px-5">
          <BrandMark compactOnMobile to="/homepage" />

          <div className="flex max-w-2xl flex-1 items-center justify-center gap-3 lg:gap-6 xl:absolute xl:left-1/2 xl:w-full xl:max-w-[740px] xl:-translate-x-1/2 2xl:max-w-4xl">
            <HeaderSearch />

            <nav aria-label="Primary navigation" className="hidden items-center gap-1 md:flex">
              {navigation.map((item) => (
                <NavLink
                  className={({ isActive }) =>
                    `rounded-full px-3 py-1.5 text-[14px] leading-[22px] font-semibold transition-colors lg:px-4 ${
                      isActive
                        ? "bg-[#4f46e5] text-white"
                        : "text-[#464555] hover:bg-[#dce9ff] hover:text-[#0b1c30]"
                    }`
                  }
                  end={item.end}
                  key={item.label}
                  to={item.to}
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-1 text-[#464555] sm:gap-2">
            <button
              className="hidden cursor-pointer items-center gap-1 rounded-full bg-[#fd6a49] px-4 py-1.5 text-[14px] leading-[22px] font-semibold text-white shadow-sm transition-colors hover:bg-[#ae3115] lg:flex"
              onClick={() => setComposerOpen(true)}
              type="button"
            >
              <Plus aria-hidden="true" className="size-[18px]" />
              Create Post
            </button>
            <Link
              aria-label="Direct messages"
              className="hidden rounded-full p-2 transition-colors hover:bg-[#dce9ff] hover:text-[#0b1c30] md:flex"
              to="/homepage/messages"
            >
              <MessageCircle className="size-5" />
            </Link>
            <NotificationsDropdown />
            <ProfileDropdown />
          </div>
        </div>
      </header>

      {/* Phones use a bottom tab bar instead of the header links (see DESIGN.md). */}
      <nav
        aria-label="Primary navigation"
        className="fixed inset-x-0 bottom-0 z-50 border-t border-[#dce9ff] bg-white/95 px-2 pt-1 pb-[max(0.25rem,env(safe-area-inset-bottom))] backdrop-blur-xl md:hidden"
      >
        <div className="mx-auto flex max-w-md items-center gap-1">
          {mobileNavigation.slice(0, 2).map(({ label, to, icon: Icon, end }) => (
            <NavLink className={mobileLinkClass} end={end} key={label} to={to}>
              <Icon aria-hidden="true" className="size-5" />
              {label}
            </NavLink>
          ))}
          <button
            aria-label="Create post"
            className="mx-1 flex size-12 shrink-0 items-center justify-center rounded-2xl bg-[#fd6a49] text-white shadow-md transition-colors hover:bg-[#ae3115]"
            onClick={() => setComposerOpen(true)}
            type="button"
          >
            <Plus aria-hidden="true" className="size-6" />
          </button>
          {mobileNavigation.slice(2).map(({ label, to, icon: Icon }) => (
            <NavLink className={mobileLinkClass} key={label} to={to}>
              <Icon aria-hidden="true" className="size-5" />
              {label}
            </NavLink>
          ))}
        </div>
      </nav>

      {composerOpen && <CreatePostModal onClose={() => setComposerOpen(false)} />}
    </>
  );
};
