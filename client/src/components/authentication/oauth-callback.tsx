import { useEffect } from "react";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import { Spinner } from "@/components/ui/spinner";
import { useDocumentTitle } from "@/hooks";
import { useAuthUser } from "@/hooks/useAuthUser";
import { apiClient } from "@/lib";

export function OAuthCallback() {
  useDocumentTitle("Signing you in");
  const navigate = useNavigate();

  useEffect(() => {
    const exchangeCode = async () => {
      const params = new URLSearchParams(window.location.search);

      const code = params.get("code");

      if (!code) {
        toast.error("OAuth login failed.");
        navigate("/login", { replace: true });
        return;
      }

      try {
        const { data } = await apiClient.post("/auth/oauth/exchange", { code });

        useAuthUser.getState().setAuthUser(data.user, data.accessToken);

        toast.success("Login successfully");

        navigate(data.user.hasCompletedOnboarding ? "/homepage" : "/onboarding", { replace: true });
      } catch {
        toast.error("Google login failed. Please try again.");

        navigate("/login", { replace: true });
      }
    };

    exchangeCode();
  }, [navigate]);

  return (
    <div className="flex min-h-screen items-center justify-center">
      <Spinner className="size-6" />
    </div>
  );
}
