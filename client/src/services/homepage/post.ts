import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type { AxiosError } from "axios";
import { useSyncExternalStore } from "react";
import toast from "react-hot-toast";
import { apiClient } from "@/lib";
import type { CreatePostProps, PostType, ResponseMessage } from "@/types";

const createFeedSessionId = () =>
  globalThis.crypto?.randomUUID?.() ?? `feed_${Date.now()}_${Math.random().toString(36).slice(2)}`;

let activeFeedSessionId = createFeedSessionId();
const feedSessionListeners = new Set<() => void>();

const subscribeToFeedSession = (listener: () => void) => {
  feedSessionListeners.add(listener);
  return () => {
    feedSessionListeners.delete(listener);
  };
};

const rotateFeedSession = () => {
  activeFeedSessionId = createFeedSessionId();
  for (const listener of feedSessionListeners) listener();
};

const useFeedSessionId = () =>
  useSyncExternalStore(
    subscribeToFeedSession,
    () => activeFeedSessionId,
    () => activeFeedSessionId,
  );

export const useGetAllPosts = () => {
  const sessionId = useFeedSessionId();

  const query = useInfiniteQuery({
    queryKey: ["getallposts", sessionId],
    initialPageParam: 1,
    queryFn: async ({ pageParam }) => {
      const res = await apiClient.get("posts", { params: { page: pageParam, sessionId } });
      return res.data as PostType[];
    },
    getNextPageParam: (lastPage, pages) => (lastPage.length < 20 ? undefined : pages.length + 1),
    refetchOnMount: "always",
    refetchOnWindowFocus: false,
    staleTime: 30_000,
    placeholderData: keepPreviousData,
  });

  return { ...query, refreshFeed: rotateFeedSession };
};

export const useGetPostById = (postId: string, enabled: boolean) => {
  return useQuery({
    queryKey: ["getpostbyid", postId],
    queryFn: async () => {
      const res = await apiClient.get(`posts/${postId}`);
      return res.data as PostType;
    },
    enabled,
  });
};

export const useCreatePost = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: CreatePostProps) => {
      const res = await apiClient.post("posts", data);
      return res.data as PostType;
    },
    onSuccess: async () => {
      rotateFeedSession();
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["getallposts"] }),
        queryClient.invalidateQueries({ queryKey: ["current-user-profile"] }),
      ]);
    },
    onError: async (err: AxiosError) => {
      const errorMessage = (err.response?.data as ResponseMessage)?.message || err.message;
      toast.error(errorMessage);
    },
  });
};

export const useDeletePost = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (postId: string) => {
      const res = await apiClient.delete(`posts/${postId}`);
      return res.data;
    },
    onSuccess: async () => {
      toast.success("Post deleted");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["getallposts"] }),
        queryClient.invalidateQueries({ queryKey: ["current-user-profile"] }),
        queryClient.invalidateQueries({ queryKey: ["public-user-profile"] }),
      ]);
    },
    onError: async (err: AxiosError) => {
      const errorMessage = (err.response?.data as ResponseMessage)?.message || err.message;
      toast.error(errorMessage);
    },
  });
};
