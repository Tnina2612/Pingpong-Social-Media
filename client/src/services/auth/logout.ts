import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { useAuthUser } from "@/hooks/useAuthUser";
import { useSocketStore } from "@/hooks/useSocketStore";
import { apiClient } from "@/lib";

export const useLogout = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const disconnectSockets = useSocketStore((state) => state.disconnect);

  return useMutation({
    mutationFn: async () => {
      await apiClient.post("/auth/logout");
    },
    onSettled: () => {
      disconnectSockets();
      queryClient.clear();
      useAuthUser.getState().clearAuth();
      navigate("/login", { replace: true });
    },
  });
};
