import { BadgeCheck, ChevronDown, Hash, Headphones, Megaphone, Mic, Settings } from "lucide-react";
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
}

export const Sidebar = ({
  serverId,
  loading = false,
  onOpenVoiceChannel,
  onOpenTextChannel,
}: Props) => {
  const { data: server, isLoading } = useGetServerById(serverId, !!serverId);
  const user = useAuthUser.getState().user;
  const showLoading = loading || isLoading;

  return (
    <nav
      aria-label="Channel navigation"
      className="hidden w-64 shrink-0 select-none flex-col justify-between bg-[#e5eeff] md:flex"
    >
      <div className="flex min-h-0 flex-col">
        <button
          type="button"
          className="flex h-16 items-center justify-between px-4 text-left shadow-sm transition-colors hover:bg-[#dce9ff]"
        >
          <span className="flex min-w-0 items-center gap-1">
            {showLoading ? (
              <Skeleton className="h-5 w-36 bg-white/70" />
            ) : (
              <span className="truncate text-[16px] leading-6 font-bold text-[#0b1c30]">
                {server?.name || "Select a Community"}
              </span>
            )}
            <BadgeCheck className="size-[18px] shrink-0 text-[#3525cd]" />
          </span>
          <ChevronDown className="size-5 shrink-0 text-[#464555]" />
        </button>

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
              <section>
                <p className="px-2 py-1 text-[11px] leading-[14px] font-bold tracking-wider text-[#777587] uppercase">
                  Welcome & Rules
                </p>
                <button
                  type="button"
                  className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-[14px] text-[#464555] hover:bg-[#dce9ff]"
                >
                  <Hash className="size-[18px] text-[#777587]" />
                  rules
                </button>
                <button
                  type="button"
                  className="flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-[14px] text-[#464555] hover:bg-[#dce9ff]"
                >
                  <span className="flex items-center gap-2">
                    <Megaphone className="size-[18px] text-[#ae3115]" />
                    announcements
                  </span>
                  <span className="rounded-full bg-[#fd6a49] px-1.5 text-[11px] font-bold text-white">
                    1
                  </span>
                </button>
              </section>
              <ChatChannel serverId={serverId} onOpenChannel={onOpenTextChannel} />
              <AudioChannel serverId={serverId} onOpenChannel={onOpenVoiceChannel} />
            </>
          )}
        </div>
      </div>

      <div className="flex h-16 items-center justify-between bg-[#dce9ff] px-2 shadow-inner">
        <div className="flex min-w-0 items-center gap-2">
          <Avatar
            alt={user?.username || "User"}
            src={user?.avatar || ""}
            size="md"
            status="online"
          />
          <div className="min-w-0">
            <p className="truncate text-[14px] font-bold text-[#0b1c30]">
              {user?.username || "Alex Rivera"}
            </p>
            <p className="truncate text-[11px] text-[#464555]">#maker-402</p>
          </div>
        </div>
        <div className="flex items-center text-[#464555]">
          <button
            type="button"
            title="Mute microphone"
            className="rounded-lg p-1.5 hover:bg-[#e5eeff]"
          >
            <Mic className="size-[18px]" />
          </button>
          <button
            type="button"
            title="Deafen audio"
            className="rounded-lg p-1.5 hover:bg-[#e5eeff]"
          >
            <Headphones className="size-[18px]" />
          </button>
          <button type="button" title="Settings" className="rounded-lg p-1.5 hover:bg-[#e5eeff]">
            <Settings className="size-[18px]" />
          </button>
        </div>
      </div>
    </nav>
  );
};
