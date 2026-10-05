import type { FC } from "react";
import type { ChannelGroupProps } from "../../types/chat";

export const ChannelGroup: FC<ChannelGroupProps> = ({ title, children }) => (
  <section>
    <div className="flex items-center justify-between px-2 py-1 text-[#777587]">
      <p className="text-[11px] leading-[14px] font-bold tracking-wider uppercase">{title}</p>
    </div>
    <div className="mt-1 space-y-0.5">{children}</div>
  </section>
);
