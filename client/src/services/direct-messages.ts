import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AxiosError } from "axios";
import toast from "react-hot-toast";
import { apiClient } from "@/lib";
import type { ResponseMessage } from "@/types";
import type {
  DirectConversation,
  DirectMessage,
  DirectMessageUser,
  SendDirectMessageInput,
} from "@/types/direct-message";

export const directMessageKeys = {
  conversations: ["direct-messages", "conversations"] as const,
  messages: (conversationId: string) =>
    ["direct-messages", "conversations", conversationId, "messages"] as const,
};

export const useDirectConversations = () =>
  useQuery({
    queryKey: directMessageKeys.conversations,
    queryFn: async () => {
      const response = await apiClient.get<DirectConversation[]>("direct-messages/conversations");
      return response.data;
    },
  });

export const useDirectMessageRecipients = (query: string, enabled: boolean) =>
  useQuery({
    queryKey: ["direct-messages", "recipients", query],
    queryFn: async () => {
      const response = await apiClient.get<DirectMessageUser[]>("direct-messages/recipients", {
        params: { query },
      });
      return response.data;
    },
    enabled,
  });

/** Messages per request; the API returns the newest page first and older pages on demand. */
export const DIRECT_MESSAGE_PAGE_SIZE = 50;

const fetchDirectMessagePage = async (conversationId: string, cursor?: string) => {
  const response = await apiClient.get<DirectMessage[]>(
    `direct-messages/conversations/${conversationId}/messages`,
    { params: { limit: DIRECT_MESSAGE_PAGE_SIZE, ...(cursor && { cursor }) } },
  );
  return response.data;
};

/**
 * The cached conversation is a flat, oldest-first list: the newest page plus any earlier pages
 * the user loaded. Refetches replace the newest page but keep the earlier history.
 */
export const useDirectMessages = (conversationId?: string) => {
  const queryClient = useQueryClient();

  return useQuery({
    queryKey: directMessageKeys.messages(conversationId || ""),
    queryFn: async () => {
      const id = conversationId as string;
      const newestPage = await fetchDirectMessagePage(id);
      const cached = queryClient.getQueryData<DirectMessage[]>(directMessageKeys.messages(id));
      if (!cached?.length || !newestPage.length) return newestPage;

      const pageStart = new Date(newestPage[0].createdAt).getTime();
      const pageIds = new Set(newestPage.map((message) => message.id));
      const earlierHistory = cached.filter(
        (message) => !pageIds.has(message.id) && new Date(message.createdAt).getTime() < pageStart,
      );
      return [...earlierHistory, ...newestPage];
    },
    enabled: Boolean(conversationId),
  });
};

/** Loads the page before the oldest cached message and prepends it to the conversation. */
export const useLoadEarlierDirectMessages = (conversationId?: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (cursor: string) => fetchDirectMessagePage(conversationId as string, cursor),
    onSuccess: (earlierPage) => {
      if (!conversationId) return;
      queryClient.setQueryData<DirectMessage[]>(
        directMessageKeys.messages(conversationId),
        (current = []) => {
          const loaded = new Set(current.map((message) => message.id));
          return [...earlierPage.filter((message) => !loaded.has(message.id)), ...current];
        },
      );
    },
    onError: (error: AxiosError) => {
      const message = (error.response?.data as ResponseMessage)?.message || error.message;
      toast.error(message);
    },
  });
};

export const useSendDirectMessage = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: SendDirectMessageInput) => {
      const response = await apiClient.post<DirectMessage>("direct-messages", input);
      return response.data;
    },
    onSuccess: (message) => {
      queryClient.setQueryData<DirectMessage[]>(
        directMessageKeys.messages(message.conversationId),
        (current = []) =>
          current.some((item) => item.id === message.id) ? current : [...current, message],
      );
      queryClient.invalidateQueries({ queryKey: directMessageKeys.conversations });
    },
    onError: (error: AxiosError) => {
      const message = (error.response?.data as ResponseMessage)?.message || error.message;
      toast.error(message);
    },
  });
};
