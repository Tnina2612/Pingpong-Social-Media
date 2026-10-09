import { create } from "zustand";
import type { User } from "@/types";

type VoiceState = {
  currentChannelId: string | null;
  participantsByChannel: Record<string, User[]>;
  activeSpeaker: Record<string, string[]>;
  userStreams: Record<string, MediaStream>; // userId -> MediaStream
  localStream: MediaStream | null;

  setActiveSpeaker: (channelId: string, userIds: string[]) => void;
  setChannel: (channelId: string | null) => void;
  setParticipants: (channelId: string, users: User[]) => void;
  setAllParticipants: (data: Record<string, User[]>) => void;
  addUser: (channelId: string, user: User) => void;
  removeUser: (channelId: string, userId: string) => void;
  addStream: (userId: string, track: MediaStreamTrack) => void;
  removeStream: (userId: string) => void;
  clearStreams: () => void;
  setLocalStream: (stream: MediaStream | null) => void;
};

export const useVoiceStore = create<VoiceState>((set) => ({
  currentChannelId: null,
  participantsByChannel: {},
  activeSpeaker: {},
  userStreams: {},
  localStream: null,
  setLocalStream: (stream) => set({ localStream: stream }),
  setChannel: (channelId) => set({ currentChannelId: channelId }),

  setActiveSpeaker: (channelId, userIds) =>
    set((state) => {
      const current = state.activeSpeaker[channelId] || [];

      if (JSON.stringify(current) === JSON.stringify(userIds)) {
        return state;
      }

      return {
        activeSpeaker: {
          ...state.activeSpeaker,
          [channelId]: userIds,
        },
      };
    }),

  setParticipants: (channelId, users) =>
    set((state) => {
      const current = state.participantsByChannel[channelId];

      // Avoid re-render
      if (JSON.stringify(current) === JSON.stringify(users)) {
        return state;
      }

      return {
        participantsByChannel: {
          ...state.participantsByChannel,
          [channelId]: users,
        },
      };
    }),

  setAllParticipants: (data) =>
    set((state) => {
      if (JSON.stringify(state.participantsByChannel) === JSON.stringify(data)) {
        return state;
      }

      return {
        participantsByChannel: data,
      };
    }),

  addUser: (channelId, user) =>
    set((state) => ({
      participantsByChannel: {
        ...state.participantsByChannel,
        [channelId]: [...(state.participantsByChannel[channelId] || []), user],
      },
    })),

  removeUser: (channelId, userId) =>
    set((state) => ({
      participantsByChannel: {
        ...state.participantsByChannel,
        [channelId]: (state.participantsByChannel[channelId] || []).filter((u) => u.id !== userId),
      },
    })),

  addStream: (userId, track) =>
    set((state) => {
      let stream = state.userStreams[userId];
      if (!stream) {
        stream = new MediaStream();
      }
      // If we already have a track of this kind, we might want to replace it, but usually addTrack is fine if we remove the old one.
      // But for simplicity:
      stream.addTrack(track);
      return {
        userStreams: {
          ...state.userStreams,
          [userId]: stream,
        },
      };
    }),

  removeStream: (userId) =>
    set((state) => {
      const newStreams = { ...state.userStreams };
      const stream = newStreams[userId];
      if (stream) {
        stream.getTracks().forEach((track) => {
          track.stop();
        });
        delete newStreams[userId];
      }
      return { userStreams: newStreams };
    }),

  clearStreams: () =>
    set((state) => {
      Object.values(state.userStreams).forEach((stream) => {
        stream.getTracks().forEach((track) => {
          track.stop();
        });
      });
      return { userStreams: {} };
    }),
}));
