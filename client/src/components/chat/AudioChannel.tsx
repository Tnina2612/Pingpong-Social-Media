import { AudioLines, Headphones, Lock, Mic, MicOff, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { useSocketStore } from "@/hooks/useSocketStore";
import { useVoiceStore } from "@/hooks/useVoiceStore";
import { useCreateChannel, useGetAllChannel } from "@/services/chat";
import type { Channel, CreateChannelProps } from "@/types";
import { joinVoice, leaveVoice } from "@/utils/signaling";

const previewMembers = [
  { id: "elena", username: "Elena R.", avatar: "https://i.pravatar.cc/64?img=47", speaking: true },
  { id: "marcus", username: "Marcus Chen", avatar: "https://i.pravatar.cc/64?img=12" },
  { id: "sophia", username: "Sophia Lin", avatar: "https://i.pravatar.cc/64?img=32", muted: true },
];

interface Props {
  serverId: string;
  onOpenChannel?: (channel: Channel) => void;
}

export const AudioChannel = ({ serverId, onOpenChannel }: Props) => {
  const { data: channels = [], isLoading } = useGetAllChannel(serverId);
  const { mutate: createChannel } = useCreateChannel();
  const [isCreating, setIsCreating] = useState(false);
  const [channelName, setChannelName] = useState("");
  const socket = useSocketStore((state) => state.signalingSocket);
  const participantsByChannel = useVoiceStore((state) => state.participantsByChannel);
  const activeSpeakers = useVoiceStore((state) => state.activeSpeaker);
  const voiceChannels = channels.filter((channel) => channel.type === "VOICE");

  const handleCreate = () => {
    if (!channelName.trim()) return;
    const payload: CreateChannelProps = { name: channelName, type: "VOICE", serverId };
    createChannel(payload, {
      onSuccess: () => {
        setChannelName("");
        setIsCreating(false);
      },
    });
  };

  const handleJoin = async (channel: Channel) => {
    onOpenChannel?.(channel);
    if (!socket?.connected) return;
    try {
      const current = useVoiceStore.getState().currentChannelId;
      if (current && current !== channel.id) await leaveVoice(socket);
      await joinVoice(socket, channel.id, serverId);
    } catch {
      await leaveVoice(socket);
      toast.error("Unable to join this voice room");
    }
  };

  useEffect(() => {
    if (!socket || !serverId) return;
    const fetchParticipants = async () => {
      const data = await socket.emitWithAck("get-voice-participants", { serverId });
      useVoiceStore.getState().setAllParticipants(data);
    };
    const handleConnect = () => void fetchParticipants();

    if (socket.connected) void fetchParticipants();
    socket.on("connect", handleConnect);

    return () => {
      socket.off("connect", handleConnect);
    };
  }, [serverId, socket]);

  return (
    <section>
      <div className="flex items-center justify-between px-2 py-1">
        <p className="text-[11px] leading-[14px] font-bold tracking-wider text-[#777587] uppercase">
          Voice Rooms
        </p>
        <span className="flex items-center gap-1.5">
          <span className="text-[11px] font-semibold text-[#006e4b] uppercase">
            {voiceChannels.length > 0 ? "3 Active" : "No Active"}
          </span>
          <button
            type="button"
            onClick={() => setIsCreating(true)}
            title="Create voice room"
            className="text-[#777587] transition-colors hover:text-[#0b1c30]"
          >
            <Plus className="size-3.5" />
          </button>
        </span>
      </div>

      <div className="mt-1 space-y-1">
        {isLoading ? (
          <div aria-label="Loading voice rooms" className="space-y-2 px-2 py-1" role="status">
            <span className="sr-only">Loading voice rooms…</span>
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-4 w-24" />
          </div>
        ) : voiceChannels.length > 0 ? (
          voiceChannels.map((channel, index) => {
            const liveParticipants = participantsByChannel[channel.id] || [];
            const members =
              liveParticipants.length > 0 ? liveParticipants : index === 0 ? previewMembers : [];
            const speakingIds = activeSpeakers[channel.id] || [];

            return (
              <div
                key={channel.id}
                className={index === 0 ? "rounded-xl bg-[#eff4ff] p-1 shadow-sm" : ""}
              >
                <button
                  type="button"
                  onClick={() => handleJoin(channel)}
                  className="flex w-full items-center justify-between rounded-lg px-1 py-1 text-left text-[14px] text-[#0b1c30] transition-colors hover:bg-[#dce9ff]"
                >
                  <span className="flex items-center gap-2 font-bold">
                    <Mic className="size-[18px] text-[#006e4b]" />
                    {channel.name}
                  </span>
                  {index === 0 && (
                    <span className="rounded-full bg-[#6ffbbe] px-1.5 py-0.5 text-[11px] font-bold text-[#002113]">
                      LIVE
                    </span>
                  )}
                </button>

                {members.length > 0 && (
                  <div className="space-y-1 pt-1 pr-1 pb-1 pl-6">
                    {members.map((member) => {
                      const speaking =
                        "speaking" in member ? member.speaking : speakingIds.includes(member.id);
                      const muted = "muted" in member && member.muted;
                      return (
                        <div
                          key={member.id}
                          className={`flex items-center justify-between rounded-lg px-1.5 py-0.5 text-[13px] ${
                            speaking ? "bg-white shadow-xs" : "text-[#464555]"
                          }`}
                        >
                          <span className="flex min-w-0 items-center gap-2">
                            <span className="relative">
                              <img
                                src={member.avatar || "/default.png"}
                                alt=""
                                className="size-5 rounded-full object-cover"
                              />
                              {speaking && (
                                <span className="absolute -inset-0.5 animate-pulse rounded-full border-2 border-[#4edea3]" />
                              )}
                            </span>
                            <span className="truncate">{member.username}</span>
                          </span>
                          {speaking ? (
                            <AudioLines className="size-3.5 text-[#006e4b]" />
                          ) : muted ? (
                            <MicOff className="size-3.5 text-[#777587]" />
                          ) : (
                            <Mic className="size-3.5 text-[#777587]" />
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })
        ) : (
          <p className="px-2 py-1.5 text-xs text-[#777587]">No active voice rooms</p>
        )}

        {isCreating && (
          <div className="space-y-2 rounded-lg bg-[#eff4ff] p-2">
            <input
              type="text"
              placeholder="Voice room name"
              value={channelName}
              onChange={(event) => setChannelName(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") handleCreate();
                if (event.key === "Escape") setIsCreating(false);
              }}
              autoFocus
              className="w-full rounded border border-[#c7c4d8] bg-white px-2 py-1 text-xs outline-none focus:border-[#4f46e5]"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleCreate}
                className="flex-1 rounded bg-[#006e4b] px-2 py-1 text-xs text-white"
              >
                Create
              </button>
              <button
                type="button"
                onClick={() => setIsCreating(false)}
                className="flex-1 rounded bg-[#dce9ff] px-2 py-1 text-xs text-[#464555]"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        <button
          type="button"
          className="flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-[14px] text-[#464555] transition-colors hover:bg-[#dce9ff]"
        >
          <span className="flex items-center gap-2">
            <Headphones className="size-[18px] text-[#777587]" />
            Focus & Work
          </span>
          <Lock className="size-4 text-[#777587]" />
        </button>
      </div>
    </section>
  );
};
