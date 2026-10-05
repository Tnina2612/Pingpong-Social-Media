import type { FC } from "react";
import { useVoiceStore } from "@/hooks/useVoiceStore";
import type { ChannelItemProps } from "../../types/chat";

export const ChannelItem: FC<ChannelItemProps> = ({
  name,
  icon,
  onClick,
  channelId,
  active = false,
}) => {
  const users = useVoiceStore((state) => state.participantsByChannel[channelId]) || [];
  const activeUsers = useVoiceStore((state) => state.activeSpeaker[channelId]) || [];

  return (
    <div>
      <button
        type="button"
        onClick={onClick}
        className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[14px] leading-[22px] transition-colors ${
          active
            ? "bg-white font-bold text-[#3525cd] shadow-sm"
            : "text-[#464555] hover:bg-[#dce9ff] hover:text-[#0b1c30]"
        }`}
      >
        <span className={active ? "text-[#3525cd]" : "text-[#777587]"}>{icon}</span>
        <span className="truncate">{name}</span>
      </button>

      {users.length > 0 && (
        <div className="mt-1 ml-6 space-y-1">
          {users.map((user) => (
            <div
              key={user.id}
              className={`flex items-center gap-2 rounded-lg px-1.5 py-0.5 text-[13px] text-[#464555] ${
                activeUsers.includes(user.id) ? "bg-white shadow-sm ring-2 ring-[#4edea3]" : ""
              }`}
            >
              <img
                src={user.avatar || "/default.png"}
                alt=""
                className="size-5 rounded-full object-cover"
              />
              <span className="truncate">{user.username}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
