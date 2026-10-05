import { Hash, MicVocal, Pin, Search, Users } from "lucide-react";
import type { FC } from "react";
import type { ChannelHeaderProps } from "../../types/chat";

export const ChannelHeader: FC<ChannelHeaderProps> = ({
  channel,
  description,
  onToggleMembers,
}) => (
  <header className="z-10 flex h-16 shrink-0 items-center justify-between bg-white px-6 shadow-sm">
    <div className="flex min-w-0 items-center gap-4">
      <div className="flex min-w-0 items-center gap-1.5">
        <Hash className="size-[22px] shrink-0 text-[#777587]" />
        <h2 className="truncate text-[20px] leading-7 font-bold text-[#0b1c30]">{channel}</h2>
      </div>
      <span className="hidden h-4 w-px bg-[#c7c4d8]/50 md:block" />
      <p className="hidden truncate text-[13px] leading-[18px] text-[#464555] lg:block">
        {description}
      </p>
    </div>
    <div className="flex shrink-0 items-center gap-1 text-[#464555]">
      <button
        type="button"
        title="Voice room stage"
        className="rounded-full p-2 transition-colors hover:bg-[#eff4ff]"
      >
        <MicVocal className="size-5" />
      </button>
      <button
        type="button"
        title="Pinned messages"
        className="rounded-full p-2 transition-colors hover:bg-[#eff4ff]"
      >
        <Pin className="size-5" />
      </button>
      <label className="relative hidden sm:block">
        <Search className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-[#777587]" />
        <input
          type="search"
          placeholder="Search in channel..."
          className="w-40 rounded-full bg-[#eff4ff] py-1 pr-3 pl-8 text-[13px] text-[#0b1c30] outline-none placeholder:text-[#777587] focus:bg-[#e5eeff] xl:w-56"
        />
      </label>
      <button
        type="button"
        onClick={onToggleMembers}
        title="Toggle member list"
        className="rounded-full p-2 transition-colors hover:bg-[#eff4ff]"
      >
        <Users className="size-5" />
      </button>
    </div>
  </header>
);
