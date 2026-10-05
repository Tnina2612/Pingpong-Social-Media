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

export const useDirectMessages = (conversationId?: string) =>
  useQuery({
    queryKey: directMessageKeys.messages(conversationId || ""),
    queryFn: async () => {
      const response = await apiClient.get<DirectMessage[]>(
        `direct-messages/conversations/${conversationId}/messages`,
      );
      return response.data;
    },
    enabled: Boolean(conversationId),
  });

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
