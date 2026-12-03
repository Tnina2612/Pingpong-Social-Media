import { Settings, X } from "lucide-react";
import { Link } from "react-router-dom";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuthUser } from "@/hooks";
import { useGetServerById } from "@/services/chat";
import type { Channel } from "@/types";
import { AudioChannel } from "./AudioChannel";
import { Avatar } from "./Avatar";
import { ChatChannel } from "./ChatChannel";

interface Props {
  serverId: string;
  loading?: boolean;
  onOpenVoiceChannel?: (channel: Channel) => void;
  onOpenTextChannel?: (channel: Channel) => void;
  /** Shows the sidebar as a drawer below the md breakpoint. */
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export const Sidebar = ({
  serverId,
  loading = false,
  onOpenVoiceChannel,
  onOpenTextChannel,
  mobileOpen = false,
  onCloseMobile,
}: Props) => {
  const { data: server, isLoading } = useGetServerById(serverId, !!serverId);
  const user = useAuthUser((state) => state.user);
  const showLoading = loading || isLoading;

  const openText = (channel: Channel) => {
    onOpenTextChannel?.(channel);
    onCloseMobile?.();
  };
  const openVoice = (channel: Channel) => {
    onOpenVoiceChannel?.(channel);
    onCloseMobile?.();
  };

  return (
    <nav
      aria-label="Channel navigation"
      className={`${
        mobileOpen ? "absolute inset-y-0 left-[72px] z-30 flex shadow-2xl" : "hidden"
      } w-64 shrink-0 select-none flex-col justify-between bg-[#e5eeff] md:static md:z-auto md:flex md:shadow-none`}
    >
      <div className="flex min-h-0 flex-col">
        <div className="flex h-16 items-center justify-between gap-2 px-4 shadow-sm">
          {showLoading ? (
            <Skeleton className="h-5 w-36 bg-white/70" />
          ) : (
            <h2 className="truncate text-[16px] leading-6 font-bold text-[#0b1c30]">
              {server?.name || "No community selected"}
            </h2>
          )}
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close channel list"
            className="rounded-full p-1.5 text-[#464555] hover:bg-[#dce9ff] md:hidden"
          >
            <X className="size-5" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-2 py-2 [scrollbar-width:none]">
          {showLoading ? (
            <div aria-label="Loading channel navigation" className="space-y-5 p-2" role="status">
              <span className="sr-only">Loading channel navigation…</span>
              {[0, 1, 2].map((group) => (
                <div className="space-y-2" key={group}>
                  <Skeleton className="h-3 w-24 bg-white/60" />
                  <Skeleton className="h-5 w-full bg-white/70" />
                  <Skeleton className="h-5 w-4/5 bg-white/70" />
                </div>
              ))}
            </div>
          ) : (
            <>
              <ChatChannel serverId={serverId} onOpenChannel={openText} />
              <AudioChannel serverId={serverId} onOpenChannel={openVoice} />
            </>
          )}
        </div>
      </div>

      <div className="flex h-16 items-center justify-between bg-[#dce9ff] px-2 shadow-inner">
        <div className="flex min-w-0 items-center gap-2">
          <Avatar
            alt={user?.username || "You"}
            src={user?.avatar || ""}
            size="md"
            status="online"
          />
          <p className="truncate text-[14px] font-bold text-[#0b1c30]">{user?.username}</p>
        </div>
        <Link
          to="/homepage/settings"
          aria-label="Settings"
          className="rounded-lg p-1.5 text-[#464555] hover:bg-[#e5eeff]"
        >
          <Settings className="size-[18px]" />
        </Link>
      </div>
    </nav>
  );
};
