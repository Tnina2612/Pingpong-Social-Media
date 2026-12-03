import { ResetPasswordOTPForm } from "@/components/authentication";
import { useDocumentTitle } from "@/hooks";

export function ResetPasswordOTP() {
  useDocumentTitle("Enter your reset code");
  return <ResetPasswordOTPForm />;
}
