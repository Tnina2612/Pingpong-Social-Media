import { Hash, PanelLeft, Users } from "lucide-react";
import type { FC } from "react";
import type { ChannelHeaderProps } from "../../types/chat";

export const ChannelHeader: FC<ChannelHeaderProps> = ({
  channel,
  description,
  onToggleMembers,
  onOpenChannels,
}) => (
  <header className="z-10 flex h-16 shrink-0 items-center justify-between gap-2 bg-white px-3 shadow-sm sm:px-6">
    <div className="flex min-w-0 items-center gap-2 sm:gap-4">
      {onOpenChannels && (
        <button
          type="button"
          onClick={onOpenChannels}
          aria-label="Show channels"
          className="rounded-full p-2 text-[#464555] transition-colors hover:bg-[#eff4ff] md:hidden"
        >
          <PanelLeft className="size-5" />
        </button>
      )}
      <div className="flex min-w-0 items-center gap-1.5">
        <Hash aria-hidden="true" className="size-[22px] shrink-0 text-[#777587]" />
        <h2 className="truncate text-[20px] leading-7 font-bold text-[#0b1c30]">{channel}</h2>
      </div>
      {description && (
        <>
          <span className="hidden h-4 w-px bg-[#c7c4d8]/50 md:block" />
          <p className="hidden truncate text-[13px] leading-[18px] text-[#464555] lg:block">
            {description}
          </p>
        </>
      )}
    </div>
    {onToggleMembers && (
      <button
        type="button"
        onClick={onToggleMembers}
        aria-label="Toggle member list"
        title="Toggle member list"
        className="hidden shrink-0 rounded-full p-2 text-[#464555] transition-colors hover:bg-[#eff4ff] xl:block"
      >
        <Users className="size-5" />
      </button>
    )}
  </header>
);
