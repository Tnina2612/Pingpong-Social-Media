import { Camera, Compass, Gamepad2, LayoutGrid, Plus } from "lucide-react";
import { type FC, useEffect, useState } from "react";
import { DetailsSidebar, Sidebar } from "@/components/chat";
import { AudioRoom } from "@/components/chat/AudioRoom";
import { ChatWindow } from "@/components/chat/ChatWindow";
import { CreateServerModal } from "@/components/chat/create-server-modal";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuthUser } from "@/hooks/useAuthUser";
import { useChatStore } from "@/hooks/useChatStore";
import { useSocketStore } from "@/hooks/useSocketStore";
import { useVoiceStore } from "@/hooks/useVoiceStore";
import { useGetAllServer } from "@/services/chat";
import type { Channel } from "@/types";
import { leaveVoice } from "@/utils/signaling";

export const ChatMessage: FC = () => {
  const { data: allServers = [], isLoading: serversLoading } = useGetAllServer();
  const [activeServer, setActiveServer] = useState<string | null>(null);
  const [isOpenCreateServer, setIsOpenCreateServer] = useState(false);
  const [membersOpen, setMembersOpen] = useState(true);
  const [activeVoiceChannel, setActiveVoiceChannel] = useState<Channel | null>(null);
  const currChannel = useChatStore((state) => state.currChannel);
  const setCurrChannel = useChatStore((state) => state.setCurrChannel);
  const accessToken = useAuthUser((state) => state.accessToken);
  const connectSocket = useSocketStore((state) => state.connect);
  const socket = useSocketStore((state) => state.socket);
  const signalingSocket = useSocketStore((state) => state.signalingSocket);

  useEffect(() => {
    if (accessToken && (!socket?.connected || !signalingSocket?.connected)) {
      connectSocket(accessToken);
    }
  }, [accessToken, connectSocket, signalingSocket?.connected, socket?.connected]);

  useEffect(() => {
    if (!activeServer && allServers.length > 0) {
      setActiveServer(allServers[0].id);
    }
  }, [activeServer, allServers]);

  useEffect(
    () => () => {
      const voiceSocket = useSocketStore.getState().signalingSocket;
      if (voiceSocket && useVoiceStore.getState().currentChannelId) {
        void leaveVoice(voiceSocket);
      }
    },
    [],
  );

  const closeActiveVoiceRoom = () => {
    const voiceSocket = useSocketStore.getState().signalingSocket;
    if (voiceSocket && useVoiceStore.getState().currentChannelId) {
      void leaveVoice(voiceSocket);
    }
    setActiveVoiceChannel(null);
  };

  const handleSelectServer = (serverId: string) => {
    closeActiveVoiceRoom();
    setActiveServer(serverId);
    setCurrChannel(null);
  };

  return (
    <div className="flex h-full min-h-0 w-full overflow-hidden bg-[#f8f9ff]">
      <aside
        aria-label="Community rail"
        className="z-20 flex w-[72px] shrink-0 select-none flex-col items-center gap-2 bg-[#dce9ff] py-4"
      >
        <div className="group relative flex w-full items-center justify-center">
          <span className="absolute left-0 h-3 w-1.5 rounded-r-full bg-[#464555]/60 transition-all group-hover:h-5" />
          <button
            type="button"
            title="Pingpong Home"
            className="flex size-12 items-center justify-center rounded-2xl bg-white text-[#3525cd] shadow-sm transition-all hover:rounded-xl hover:bg-[#3525cd] hover:text-white"
          >
            <LayoutGrid className="size-[26px]" />
          </button>
        </div>

        <div className="my-1 h-0.5 w-8 rounded-full bg-[#c7c4d8]/50" />

        <div className="flex w-full flex-1 flex-col items-center gap-2 overflow-y-auto py-1 [scrollbar-width:none]">
          {serversLoading && (
            <div aria-label="Loading communities" className="space-y-2" role="status">
              <span className="sr-only">Loading communities…</span>
              {[0, 1, 2, 3].map((item) => (
                <Skeleton className="size-12 rounded-2xl bg-white/70" key={item} />
              ))}
            </div>
          )}
          {!serversLoading &&
            allServers.map((server, index) => {
              const isActive = activeServer === server.id;
              const initials = server.name
                .split(/\s+/)
                .slice(0, 2)
                .map((part) => part[0])
                .join("")
                .toUpperCase();

              return (
                <div
                  key={server.id}
                  className="group relative flex w-full items-center justify-center"
                >
                  <span
                    className={`absolute left-0 w-1.5 rounded-r-full bg-[#3525cd] transition-all ${
                      isActive ? "h-10" : "h-0 group-hover:h-5"
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => handleSelectServer(server.id)}
                    title={server.name}
                    className={`relative flex size-12 items-center justify-center overflow-hidden font-bold shadow-sm transition-all hover:rounded-xl ${
                      isActive
                        ? "rounded-xl bg-[#4f46e5] text-[#dad7ff]"
                        : "rounded-2xl bg-[#e5eeff] text-[#464555] hover:bg-[#e2dfff] hover:text-[#0f0069]"
                    }`}
                  >
                    {server.iconUrl ? (
                      <img src={server.iconUrl} alt="" className="size-full object-cover" />
                    ) : index === 2 ? (
                      <Gamepad2 className="size-6" />
                    ) : index === 3 ? (
                      <Camera className="size-6" />
                    ) : (
                      initials || "PP"
                    )}
                    {isActive && (
                      <span className="absolute -top-0.5 -right-0.5 size-3.5 rounded-full border-2 border-[#dce9ff] bg-[#fd6a49]" />
                    )}
                  </button>
                </div>
              );
            })}

          <button
            type="button"
            onClick={() => setIsOpenCreateServer(true)}
            title="Explore or add community"
            className="mt-1 flex size-12 items-center justify-center rounded-2xl bg-[#eff4ff] text-[#005338] shadow-sm transition-all hover:rounded-xl hover:bg-[#006e4b] hover:text-white"
          >
            <Plus className="size-6" />
          </button>
        </div>

        <button
          type="button"
          title="Explore communities"
          className="flex size-10 items-center justify-center rounded-full text-[#464555] transition-colors hover:bg-[#e5eeff] hover:text-[#0b1c30]"
        >
          <Compass className="size-5" />
        </button>
      </aside>

      {isOpenCreateServer && <CreateServerModal onClose={() => setIsOpenCreateServer(false)} />}
      <Sidebar
        serverId={activeServer || ""}
        loading={serversLoading}
        onOpenVoiceChannel={setActiveVoiceChannel}
        onOpenTextChannel={closeActiveVoiceRoom}
      />
      {activeVoiceChannel ? (
        <AudioRoom
          channel={activeVoiceChannel}
          serverId={activeServer || ""}
          onLeave={() => setActiveVoiceChannel(null)}
        />
      ) : (
        <>
          <ChatWindow
            channel={currChannel}
            loading={serversLoading}
            onToggleMembers={() => setMembersOpen((open) => !open)}
          />
          {membersOpen && <DetailsSidebar />}
        </>
      )}
    </div>
  );
};

export default ChatMessage;
