import { LoginForm } from "@/components/authentication";
import { useDocumentTitle } from "@/hooks";

export const Login = () => {
  useDocumentTitle("Log in");
  return <LoginForm />;
};
