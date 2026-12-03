import { InputOTPForm } from "@/components/authentication";
import { useDocumentTitle } from "@/hooks";

export const VerifyOtp = () => {
  useDocumentTitle("Verify your email");
  return <InputOTPForm />;
};
