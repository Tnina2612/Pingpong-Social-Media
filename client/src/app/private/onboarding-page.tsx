import OnboardingModal from "@/components/homepage/onboarding-modal";
import { useDocumentTitle } from "@/hooks";

export const OnboardingPage = () => {
  useDocumentTitle("Choose your interests");
  return <OnboardingModal />;
};
