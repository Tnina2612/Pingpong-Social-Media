import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AxiosError } from "axios";
import toast from "react-hot-toast";
import { useAuthUser } from "@/hooks";
import { apiClient } from "@/lib";
import type {
  CurrentUserPost,
  CurrentUserProfile,
  PublicUserProfile,
  ResponseMessage,
  UpdateCurrentUserInput,
} from "@/types";

export const profileKeys = {
  current: ["current-user-profile"] as const,
  posts: ["current-user-profile", "posts"] as const,
  public: (userId: string) => ["public-user-profile", userId] as const,
  publicPosts: (userId: string) => ["public-user-profile", userId, "posts"] as const,
};

export const useCurrentUserProfile = () =>
  useQuery({
    queryKey: profileKeys.current,
    queryFn: async () => {
      const response = await apiClient.get<CurrentUserProfile>("users/me");
      return {
        ...response.data,
        selectedCategories: response.data.selectedCategories || [],
        stats: response.data.stats || { postCount: 0, friendCount: 0, communityCount: 0 },
        topCollaborators: response.data.topCollaborators || [],
      };
    },
  });

export const useCurrentUserPosts = () =>
  useQuery({
    queryKey: profileKeys.posts,
    queryFn: async () => {
      const response = await apiClient.get<CurrentUserPost[]>("users/me/posts");
      return response.data;
    },
  });

export const usePublicUserProfile = (userId?: string) =>
  useQuery({
    queryKey: profileKeys.public(userId || ""),
    queryFn: async () => {
      const response = await apiClient.get<PublicUserProfile>(`users/${userId}`);
      return {
        ...response.data,
        selectedCategories: response.data.selectedCategories || [],
        stats: response.data.stats || { postCount: 0, friendCount: 0, communityCount: 0 },
        topCollaborators: response.data.topCollaborators || [],
        mutualConnections: response.data.mutualConnections || [],
        mutualConnectionCount: response.data.mutualConnectionCount || 0,
        communities: response.data.communities || [],
      };
    },
    enabled: Boolean(userId),
  });

export const usePublicUserPosts = (userId?: string) =>
  useQuery({
    queryKey: profileKeys.publicPosts(userId || ""),
    queryFn: async () => {
      const response = await apiClient.get<CurrentUserPost[]>(`users/${userId}/posts`);
      return response.data;
    },
    enabled: Boolean(userId),
  });

export const useUpdateCurrentUser = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: UpdateCurrentUserInput) => {
      const response = await apiClient.patch<CurrentUserProfile>("users/me", input);
      return response.data;
    },
    onSuccess: (updated) => {
      const auth = useAuthUser.getState();
      if (auth.user && auth.accessToken) {
        auth.setAuthUser({ ...auth.user, ...updated }, auth.accessToken);
      }
      queryClient.setQueryData<CurrentUserProfile>(profileKeys.current, (current) =>
        current ? { ...current, ...updated } : current,
      );
      // Posts embed their author's name and avatar, so refresh them to show the new identity.
      void queryClient.invalidateQueries({ queryKey: profileKeys.posts });
      void queryClient.invalidateQueries({ queryKey: ["getallposts"] });
      toast.success("Profile updated");
    },
    onError: (error: AxiosError) => {
      const message = (error.response?.data as ResponseMessage)?.message || error.message;
      toast.error(message);
    },
  });
};
