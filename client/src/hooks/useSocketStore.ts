import { io, Socket } from "socket.io-client";
import { create } from "zustand";
import { initVoiceSocket } from "@/utils/signaling";

interface SocketStore {
  socket: Socket | null;
  signalingSocket: Socket | null;
  connect: (token: string) => void;
  disconnect: () => void;
}

const SOCKET_BASE_URL = import.meta.env.VITE_SOCKET_BASE_URL || window.location.origin;

export const useSocketStore = create<SocketStore>((set, get) => {
  return {
    socket: null,
    signalingSocket: null,

    connect: (token: string) => {
      const existingSocket = get().socket;
      const existingSignalingSocket = get().signalingSocket;
      const nextSocket =
        existingSocket || io(SOCKET_BASE_URL, { auth: { token }, autoConnect: true });
      const nextSignalingSocket =
        existingSignalingSocket ||
        io(`${SOCKET_BASE_URL}/signaling`, { auth: { token }, autoConnect: true });
      if (!nextSocket.connected) nextSocket.connect();
      if (!nextSignalingSocket.connected) nextSignalingSocket.connect();

      set({ socket: nextSocket, signalingSocket: nextSignalingSocket });
      initVoiceSocket(nextSignalingSocket);
    },

    disconnect: () => {
      const currentSocket = get().socket;
      const currentSignalingSocket = get().signalingSocket;
      currentSocket?.disconnect();
      currentSignalingSocket?.disconnect();
      set({ socket: null, signalingSocket: null });
    },
  };
});
