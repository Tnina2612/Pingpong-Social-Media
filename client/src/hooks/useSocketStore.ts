import type { Socket } from "socket.io-client";
import { create } from "zustand";

interface SocketStore {
  socket: Socket | null;
  signalingSocket: Socket | null;
  connect: (token: string) => void;
  disconnect: () => void;
}

const SOCKET_BASE_URL = import.meta.env.VITE_SOCKET_BASE_URL || window.location.origin;

// Incremented by every connect and disconnect so a connect whose client code is still loading
// can tell that it was superseded (for example by a logout) and must not open sockets.
let connectAttempt = 0;

export const useSocketStore = create<SocketStore>((set, get) => {
  return {
    socket: null,
    signalingSocket: null,

    connect: (token: string) => {
      const attempt = ++connectAttempt;

      // The Socket.IO and mediasoup clients load on first connect, so public pages that only
      // import this store (through the login and logout services) do not download them.
      Promise.all([import("socket.io-client"), import("@/utils/signaling")])
        .then(([{ io }, { initVoiceSocket }]) => {
          if (attempt !== connectAttempt) return;

          const existingSocket = get().socket;
          const existingSignalingSocket = get().signalingSocket;
          const nextSocket =
            existingSocket || io(SOCKET_BASE_URL, { auth: { token }, autoConnect: true });
          const nextSignalingSocket =
            existingSignalingSocket ||
            io(`${SOCKET_BASE_URL}/signaling`, { auth: { token }, autoConnect: true });
          // `active` covers connected, connecting, and reconnecting sockets. Calling connect() on
          // a socket that is mid-handshake restarts it, so only revive sockets that are idle.
          if (!nextSocket.active) nextSocket.connect();
          if (!nextSignalingSocket.active) nextSignalingSocket.connect();

          set({ socket: nextSocket, signalingSocket: nextSignalingSocket });
          initVoiceSocket(nextSignalingSocket);
        })
        .catch((error) => {
          console.error("Could not load the realtime client", error);
        });
    },

    disconnect: () => {
      connectAttempt += 1;
      const currentSocket = get().socket;
      const currentSignalingSocket = get().signalingSocket;
      currentSocket?.disconnect();
      currentSignalingSocket?.disconnect();
      set({ socket: null, signalingSocket: null });
    },
  };
});
