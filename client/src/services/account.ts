import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { AxiosError } from "axios";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import { useAuthUser } from "@/hooks";
import { useSocketStore } from "@/hooks/useSocketStore";
import { apiClient } from "@/lib";
import type { ResponseMessage } from "@/types/response";

export const useDeleteAccount = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const disconnectSockets = useSocketStore((state) => state.disconnect);

  return useMutation({
    mutationFn: async (confirmation: string) => {
      const response = await apiClient.delete<ResponseMessage>("/users/me", {
        data: { confirmation },
      });
      return response.data;
    },
    onSuccess: (response) => {
      disconnectSockets();
      queryClient.clear();
      useAuthUser.getState().clearAuth();
      toast.success(response.message);
      navigate("/", { replace: true });
    },
    onError: (error: AxiosError) => {
      const message = (error.response?.data as ResponseMessage)?.message || error.message;
      toast.error(message);
    },
  });
};
