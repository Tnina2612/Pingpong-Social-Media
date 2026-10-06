import {
  ArrowRight,
  ChevronRight,
  CircleHelp,
  Loader2,
  LogOut,
  MessageSquareWarning,
  MoonStar,
  Settings,
  UserRound,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { Link } from "react-router-dom";
import fallbackAvatar from "@/assets/avatar.png";
import { useAuthUser } from "@/hooks";
import { openSentryFeedback } from "@/lib/sentry-feedback";
import { useLogout } from "@/services/auth";

const menuActions = [
  { label: "Settings and privacy", icon: Settings, href: "/homepage/settings" },
  { label: "Help and support", icon: CircleHelp, href: "/support" },
  { label: "Incident report", icon: MessageSquareWarning, action: "feedback" },
  { label: "Display and accessibility", icon: MoonStar, action: "display", hasSubmenu: true },
] as const;

export const ProfileDropdown = () => {
  const { user } = useAuthUser();
  const { mutate: logout, isPending: isLoggingOut } = useLogout();
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    const closeOnOutsideClick = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };

    document.addEventListener("mousedown", closeOnOutsideClick);
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("mousedown", closeOnOutsideClick);
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [isOpen]);

  const username = user?.username || "Pingpong member";

  const handleMenuAction = (action: "feedback" | "display", label: string) => {
    setIsOpen(false);

    if (action === "feedback") {
      void openSentryFeedback().then((opened) => {
        if (!opened) toast.error("Incident reporting is unavailable right now.");
      });
      return;
    }

    toast(`${label} is coming soon.`);
  };

  return (
    <div className="relative ml-1 cursor-pointer" ref={menuRef}>
      <button
        aria-expanded={isOpen}
        aria-haspopup="menu"
        aria-label="Open profile menu"
        className="relative flex rounded-full outline-none transition-transform hover:scale-[1.03] focus-visible:ring-2 focus-visible:ring-[#3525cd]/40 focus-visible:ring-offset-2"
        onClick={() => setIsOpen((open) => !open)}
        type="button"
      >
        <img
          alt={`${username}'s profile`}
          className="size-8 rounded-full object-cover"
          src={user?.avatar || fallbackAvatar}
        />
        <span className="absolute right-0 bottom-0 size-2.5 rounded-full bg-[#005338] ring-2 ring-white" />
      </button>

      {isOpen && (
        <div
          aria-label="Profile menu"
          className="absolute top-[calc(100%+12px)] right-0 z-[70] w-[310px] overflow-hidden rounded-2xl border border-[#e5eeff] bg-white p-2.5 shadow-[0_18px_55px_rgba(11,28,48,0.18)]"
          role="menu"
        >
          <div className="rounded-xl bg-[#f8f9ff] p-3">
            <div className="flex items-center gap-3">
              <span className="relative shrink-0">
                <img
                  alt=""
                  className="size-12 rounded-full object-cover ring-2 ring-white"
                  src={user?.avatar || fallbackAvatar}
                />
                <span className="absolute right-0 bottom-0 size-3 rounded-full bg-[#005338] ring-2 ring-white" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-[15px] leading-5 font-bold text-[#0b1c30]">
                  {username}
                </p>
                <p className="mt-0.5 text-[12px] leading-4 text-[#777587]">Your Pingpong profile</p>
              </div>
            </div>

            <Link
              className="mt-3 flex w-full items-center justify-between rounded-xl bg-white px-3 py-2.5 text-[13px] font-semibold text-[#3525cd] shadow-sm ring-1 ring-[#e5eeff] transition-colors hover:bg-[#e5eeff]"
              onClick={() => setIsOpen(false)}
              role="menuitem"
              to="/homepage/profile"
            >
              <span className="flex items-center gap-2">
                <UserRound className="size-4" />
                View profile
              </span>
              <ArrowRight className="size-4" />
            </Link>
          </div>

          <div className="my-2 h-px bg-[#e5eeff]" />

          <div className="space-y-0.5">
            {menuActions.map((item) => {
              const ItemIcon = item.icon;

              if ("href" in item) {
                return (
                  <Link
                    className="group flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left text-[13px] font-medium text-[#464555] transition-colors hover:bg-[#eff4ff] hover:text-[#0b1c30]"
                    key={item.label}
                    onClick={() => setIsOpen(false)}
                    role="menuitem"
                    to={item.href}
                  >
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#eff4ff] text-[#464555] transition-colors group-hover:bg-white group-hover:text-[#3525cd]">
                      <ItemIcon className="size-[18px]" />
                    </span>
                    <span className="min-w-0 flex-1">{item.label}</span>
                    <ChevronRight className="size-4 text-[#777587] transition-transform group-hover:translate-x-0.5" />
                  </Link>
                );
              }

              return (
                <button
                  className="group flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left text-[13px] font-medium text-[#464555] transition-colors hover:bg-[#eff4ff] hover:text-[#0b1c30]"
                  key={item.label}
                  onClick={() => handleMenuAction(item.action, item.label)}
                  role="menuitem"
                  type="button"
                >
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#eff4ff] text-[#464555] transition-colors group-hover:bg-white group-hover:text-[#3525cd]">
                    <ItemIcon className="size-[18px]" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block">{item.label}</span>
                  </span>
                  {"hasSubmenu" in item && item.hasSubmenu && (
                    <ChevronRight className="size-4 text-[#777587] transition-transform group-hover:translate-x-0.5" />
                  )}
                </button>
              );
            })}

            <button
              className="group flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left text-[13px] font-medium text-[#464555] transition-colors hover:bg-[#fff0ec] hover:text-[#ae3115] disabled:cursor-wait disabled:opacity-60"
              disabled={isLoggingOut}
              onClick={() => logout()}
              role="menuitem"
              type="button"
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#eff4ff] text-[#464555] transition-colors group-hover:bg-white group-hover:text-[#ae3115]">
                {isLoggingOut ? (
                  <Loader2 className="size-[18px] animate-spin" />
                ) : (
                  <LogOut className="size-[18px]" />
                )}
              </span>
              <span>{isLoggingOut ? "Logging out..." : "Log out"}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
