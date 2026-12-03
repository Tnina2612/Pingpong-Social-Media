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
}

export const friendshipKeys = {
  friends: ["friendships", "friends"] as const,
  incoming: ["friendships", "requests", "incoming"] as const,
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
      (await apiClient.get<FriendSummary[]>("friendships/requests/incoming")).data,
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
