import { ResetPasswordForm } from "@/components/authentication";
import { useDocumentTitle } from "@/hooks";

export const ResetPassword = () => {
  useDocumentTitle("Reset your password");
  return <ResetPasswordForm />;
};
