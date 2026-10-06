import { Hash, MessageSquare, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { useChatStore } from "@/hooks/useChatStore";
import { useCreateChannel, useGetAllChannel } from "@/services/chat";
import type { Channel, CreateChannelProps } from "@/types";
import { ChannelGroup } from "./ChannelGroup";
import { ChannelItem } from "./ChannelItem";

interface Props {
  serverId: string;
  onOpenChannel?: (channel: Channel) => void;
}

export const ChatChannel = ({ serverId, onOpenChannel }: Props) => {
  const { data: channels = [], isLoading } = useGetAllChannel(serverId);
  const { mutate: createChannel } = useCreateChannel();
  const currChannel = useChatStore((state) => state.currChannel);
  const setCurrChannel = useChatStore((state) => state.setCurrChannel);
  const [isCreating, setIsCreating] = useState(false);
  const [channelName, setChannelName] = useState("");
  const textChannels = channels.filter((channel) => channel.type === "TEXT");

  useEffect(() => {
    if (textChannels.length > 0 && (!currChannel || currChannel.serverId !== serverId)) {
      setCurrChannel(textChannels[0]);
    }
  }, [currChannel, serverId, setCurrChannel, textChannels]);

  const handleCreate = () => {
    if (!channelName.trim()) return;

    const payload: CreateChannelProps = {
      name: channelName,
      type: "TEXT",
      serverId,
    };

    createChannel(payload, {
      onSuccess: () => {
        setChannelName("");
        setIsCreating(false);
      },
    });
  };

  const handleClickChannel = (channel: Channel) => {
    setCurrChannel(channel);
    onOpenChannel?.(channel);
  };

  return (
    <ChannelGroup title="Text Channels">
      {isLoading ? (
        <div aria-label="Loading text channels" className="space-y-2 px-2 py-1" role="status">
          <span className="sr-only">Loading text channels…</span>
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-4 w-36" />
        </div>
      ) : textChannels.length > 0 ? (
        textChannels.map((channel, index) => (
          <ChannelItem
            key={channel.id}
            channelId={channel.id}
            name={channel.name}
            icon={
              index === 1 ? (
                <MessageSquare className="size-[18px]" />
              ) : (
                <Hash className="size-[18px]" />
              )
            }
            active={currChannel?.id === channel.id}
            onClick={() => handleClickChannel(channel)}
          />
        ))
      ) : (
        <p className="px-2 py-1.5 text-xs text-[#777587]">No text channels</p>
      )}

      {!isCreating ? (
        <button
          type="button"
          onClick={() => setIsCreating(true)}
          className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-xs text-[#777587] transition-colors hover:bg-[#dce9ff] hover:text-[#0b1c30]"
        >
          <Plus className="size-4" />
          Create Channel
        </button>
      ) : (
        <div className="space-y-2 rounded-lg bg-[#eff4ff] p-2">
          <input
            type="text"
            placeholder="Channel name"
            value={channelName}
            onChange={(event) => setChannelName(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") handleCreate();
              if (event.key === "Escape") {
                setIsCreating(false);
                setChannelName("");
              }
            }}
            autoFocus
            className="w-full rounded border border-[#c7c4d8] bg-white px-2 py-1 text-xs text-[#0b1c30] outline-none focus:border-[#4f46e5]"
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleCreate}
              className="flex-1 rounded bg-[#4f46e5] px-2 py-1 text-xs text-white"
            >
              Create
            </button>
            <button
              type="button"
              onClick={() => {
                setIsCreating(false);
                setChannelName("");
              }}
              className="flex-1 rounded bg-[#dce9ff] px-2 py-1 text-xs text-[#464555]"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </ChannelGroup>
  );
};
