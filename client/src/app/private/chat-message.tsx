import { Home, Plus } from "lucide-react";
import { type FC, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { DetailsSidebar, Sidebar } from "@/components/chat";
import { AudioRoom } from "@/components/chat/AudioRoom";
import { ChatWindow } from "@/components/chat/ChatWindow";
import { CreateServerModal } from "@/components/chat/create-server-modal";
import { Skeleton } from "@/components/ui/skeleton";
import { useDocumentTitle } from "@/hooks";
import { useAuthUser } from "@/hooks/useAuthUser";
import { useChatStore } from "@/hooks/useChatStore";
import { useSocketStore } from "@/hooks/useSocketStore";
import { useVoiceStore } from "@/hooks/useVoiceStore";
import { useGetAllServer } from "@/services/chat";
import type { Channel } from "@/types";
import { leaveVoice } from "@/utils/signaling";

export const ChatMessage: FC = () => {
  useDocumentTitle("Communities");
  const { data: allServers = [], isLoading: serversLoading } = useGetAllServer();
  const [searchParams, setSearchParams] = useSearchParams();
  // The feed and profile sidebars link here with ?server=<id> to open a specific community.
  const requestedServer = searchParams.get("server");
  const [activeServer, setActiveServer] = useState<string | null>(requestedServer);
  const [channelsOpen, setChannelsOpen] = useState(false);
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
    if (serversLoading) return;
    const activeExists = allServers.some((server) => server.id === activeServer);
    if (!activeExists) setActiveServer(allServers[0]?.id ?? null);
  }, [activeServer, allServers, serversLoading]);

  useEffect(() => {
    if (!requestedServer) return;
    setActiveServer(requestedServer);
    setCurrChannel(null);
    setSearchParams({}, { replace: true });
  }, [requestedServer, setCurrChannel, setSearchParams]);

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
    <div className="relative flex h-full min-h-0 w-full overflow-hidden bg-[#f8f9ff]">
      <h1 className="sr-only">Communities</h1>
      <aside
        aria-label="Community rail"
        className="z-20 flex w-[72px] shrink-0 select-none flex-col items-center gap-2 bg-[#dce9ff] py-4"
      >
        <Link
          to="/homepage"
          aria-label="Back to feed"
          title="Back to feed"
          className="flex size-12 items-center justify-center rounded-2xl bg-white text-[#3525cd] shadow-sm transition-all hover:rounded-xl hover:bg-[#3525cd] hover:text-white"
        >
          <Home className="size-6" />
        </Link>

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
            allServers.map((server) => {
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
                    aria-label={server.name}
                    aria-current={isActive ? "true" : undefined}
                    title={server.name}
                    className={`relative flex size-12 items-center justify-center overflow-hidden font-bold shadow-sm transition-all hover:rounded-xl ${
                      isActive
                        ? "rounded-xl bg-[#4f46e5] text-[#dad7ff]"
                        : "rounded-2xl bg-[#e5eeff] text-[#464555] hover:bg-[#e2dfff] hover:text-[#0f0069]"
                    }`}
                  >
                    {server.iconUrl ? (
                      <img src={server.iconUrl} alt="" className="size-full object-cover" />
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
            aria-label="Create a community"
            title="Create a community"
            className="mt-1 flex size-12 items-center justify-center rounded-2xl bg-[#eff4ff] text-[#005338] shadow-sm transition-all hover:rounded-xl hover:bg-[#006e4b] hover:text-white"
          >
            <Plus className="size-6" />
          </button>
        </div>
      </aside>

      {isOpenCreateServer && <CreateServerModal onClose={() => setIsOpenCreateServer(false)} />}
      <Sidebar
        serverId={activeServer || ""}
        loading={serversLoading}
        onOpenVoiceChannel={setActiveVoiceChannel}
        onOpenTextChannel={closeActiveVoiceRoom}
        mobileOpen={channelsOpen}
        onCloseMobile={() => setChannelsOpen(false)}
      />
      {channelsOpen && (
        <button
          type="button"
          aria-label="Close channel list"
          className="absolute inset-0 z-20 bg-[#213145]/30 md:hidden"
          onClick={() => setChannelsOpen(false)}
        />
      )}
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
            hasServer={allServers.length > 0}
            onToggleMembers={() => setMembersOpen((open) => !open)}
            onOpenChannels={() => setChannelsOpen(true)}
          />
          {membersOpen && activeServer && <DetailsSidebar serverId={activeServer} />}
        </>
      )}
    </div>
  );
};

export default ChatMessage;
