import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AxiosError } from "axios";
import toast from "react-hot-toast";
import { apiClient } from "@/lib";
import type { ResponseMessage } from "@/types";
import { profileKeys } from "./profile";

export interface FriendSummary {
  id: string;
  username: string;
  avatar?: string | null;
  bio?: string | null;
}

export interface FriendRequestSummary extends FriendSummary {
  /** When the request was sent (ISO date string). */
  requestedAt: string;
}

export const FRIENDS_TABS = ["friends", "requests", "sent", "blocked"] as const;
export type FriendsTab = (typeof FRIENDS_TABS)[number];

/**
 * Link to a person on the Friends page (e.g. from a notification): the page opens the given
 * tab, then scrolls to and highlights that person.
 */
export const friendsPagePath = (tab: FriendsTab, userId?: string) => {
  const params = new URLSearchParams({ tab });
  if (userId) params.set("user", userId);
  return `/homepage/friends?${params.toString()}`;
};

export const friendshipKeys = {
  friends: ["friendships", "friends"] as const,
  incoming: ["friendships", "requests", "incoming"] as const,
  outgoing: ["friendships", "requests", "outgoing"] as const,
  blocked: ["friendships", "blocked"] as const,
};

const showError = (error: AxiosError) => {
  const message = (error.response?.data as ResponseMessage)?.message || error.message;
  toast.error(Array.isArray(message) ? message[0] : message);
};

export const useFriends = () =>
  useQuery({
    queryKey: friendshipKeys.friends,
    queryFn: async () => (await apiClient.get<FriendSummary[]>("friendships/friends")).data,
  });

export const useIncomingFriendRequests = () =>
  useQuery({
    queryKey: friendshipKeys.incoming,
    queryFn: async () =>
      (await apiClient.get<FriendRequestSummary[]>("friendships/requests/incoming")).data,
  });

export const useOutgoingFriendRequests = () =>
  useQuery({
    queryKey: friendshipKeys.outgoing,
    queryFn: async () =>
      (await apiClient.get<FriendRequestSummary[]>("friendships/requests/outgoing")).data,
  });

export const useBlockedUsers = () =>
  useQuery({
    queryKey: friendshipKeys.blocked,
    queryFn: async () => (await apiClient.get<FriendSummary[]>("friendships/blocked")).data,
  });

/** Invalidates every view that shows friendship state after a change. */
const useRefreshFriendships = () => {
  const queryClient = useQueryClient();
  return (userId: string) =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ["friendships"] }),
      queryClient.invalidateQueries({ queryKey: profileKeys.current }),
      queryClient.invalidateQueries({ queryKey: profileKeys.public(userId) }),
    ]);
};

export const useRespondToFriendRequest = () => {
  const refresh = useRefreshFriendships();
  return useMutation({
    mutationFn: async ({ userId, accept }: { userId: string; accept: boolean }) =>
      (await apiClient.post(`friendships/${accept ? "accept" : "reject"}/${userId}`)).data,
    onSuccess: async (_data, { userId, accept }) => {
      await refresh(userId);
      toast.success(accept ? "Friend request accepted" : "Friend request declined");
    },
    onError: showError,
  });
};

export const useSendFriendRequest = () => {
  const refresh = useRefreshFriendships();
  return useMutation({
    mutationFn: async (userId: string) =>
      (await apiClient.post(`friendships/request/${userId}`)).data,
    onSuccess: async (_data, userId) => {
      await refresh(userId);
      toast.success("Friend request sent");
    },
    onError: showError,
  });
};

export const useRemoveFriend = () => {
  const refresh = useRefreshFriendships();
  return useMutation({
    mutationFn: async (userId: string) =>
      (await apiClient.delete(`friendships/remove/${userId}`)).data,
    onSuccess: async (_data, userId) => {
      await refresh(userId);
      toast.success("Removed from friends");
    },
    onError: showError,
  });
};

export const useCancelFriendRequest = () => {
  const refresh = useRefreshFriendships();
  return useMutation({
    mutationFn: async (userId: string) =>
      (await apiClient.delete(`friendships/request/${userId}`)).data,
    onSuccess: async (_data, userId) => {
      await refresh(userId);
      toast.success("Friend request canceled");
    },
    onError: showError,
  });
};

export const useBlockUser = () => {
  const refresh = useRefreshFriendships();
  return useMutation({
    mutationFn: async (userId: string) =>
      (await apiClient.post(`friendships/block/${userId}`)).data,
    onSuccess: async (_data, userId) => {
      await refresh(userId);
      toast.success("User blocked");
    },
    onError: showError,
  });
};

export const useUnblockUser = () => {
  const refresh = useRefreshFriendships();
  return useMutation({
    mutationFn: async (userId: string) =>
      (await apiClient.delete(`friendships/unblock/${userId}`)).data,
    onSuccess: async (_data, userId) => {
      await refresh(userId);
      toast.success("User unblocked");
    },
    onError: showError,
  });
};
