import { Compass } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuthUser, useDocumentTitle } from "@/hooks";
import { primaryActionClass, StatusPage, secondaryActionClass } from "./status-page";

export const NotFoundContent = () => {
  const isSignedIn = useAuthUser((state) => Boolean(state.accessToken));

  return (
    <StatusPage
      actions={
        <>
          <Link className={primaryActionClass} to={isSignedIn ? "/homepage" : "/"}>
            {isSignedIn ? "Back to your feed" : "Go to the home page"}
          </Link>
          <Link className={secondaryActionClass} to="/support">
            Visit the Support Center
          </Link>
        </>
      }
      description="The link may be broken, or the page may have been moved or removed."
      eyebrow="Error 404"
      icon={Compass}
      title="We couldn't find that page"
    />
  );
};

export const NotFoundPage = () => {
  useDocumentTitle("Page not found");
  return <NotFoundContent />;
};
