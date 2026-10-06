import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AxiosError } from "axios";
import toast from "react-hot-toast";
import { apiClient } from "@/lib";
import type { CreatePostProps, PostType, ResponseMessage } from "@/types";

export const useGetAllPosts = () => {
  return useInfiniteQuery({
    queryKey: ["getallposts"],
    initialPageParam: 1,
    queryFn: async ({ pageParam }) => {
      const res = await apiClient.get("posts", { params: { page: pageParam } });
      return res.data as PostType[];
    },
    getNextPageParam: (lastPage, pages) => (lastPage.length === 0 ? undefined : pages.length + 1),
  });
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
