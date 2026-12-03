import { SignupForm } from "@/components/authentication";
import { useDocumentTitle } from "@/hooks";

export const SignUp = () => {
  useDocumentTitle("Create your account");
  return <SignupForm />;
};
