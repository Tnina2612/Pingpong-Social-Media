import * as Sentry from "@sentry/react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { useEffect } from "react";
import { isRouteErrorResponse, Link, useRouteError } from "react-router-dom";
import { useDocumentTitle } from "@/hooks";
import { NotFoundContent } from "./not-found-page";
import { primaryActionClass, StatusPage, secondaryActionClass } from "./status-page";

// Browsers report a missing lazy-loaded chunk this way, typically after a new deployment
// replaced the files referenced by an already-open tab.
const isStaleChunkError = (error: unknown) =>
  error instanceof Error &&
  /dynamically imported module|Importing a module script failed|Loading chunk/i.test(error.message);

export const ErrorPage = () => {
  const error = useRouteError();
  const isNotFound = isRouteErrorResponse(error) && error.status === 404;
  const isStaleChunk = isStaleChunkError(error);
  useDocumentTitle(isNotFound ? "Page not found" : "Something went wrong");

  useEffect(() => {
    if (isNotFound || isStaleChunk) return;
    if (!isRouteErrorResponse(error) || error.status >= 500) {
      Sentry.captureException(error);
    }
  }, [error, isNotFound, isStaleChunk]);

  if (isNotFound) return <NotFoundContent />;

  return (
    <StatusPage
      actions={
        <>
          <button
            className={primaryActionClass}
            onClick={() => window.location.reload()}
            type="button"
          >
            <RefreshCw aria-hidden="true" className="size-4" /> Reload page
          </button>
          <Link className={secondaryActionClass} to="/">
            Go to the home page
          </Link>
        </>
      }
      description={
        isStaleChunk
          ? "A new version of Pingpong was released while this tab was open. Reload to continue."
          : "This page failed to load. Reloading usually fixes it; if it keeps happening, contact support."
      }
      eyebrow={isStaleChunk ? "Update available" : "Unexpected error"}
      icon={isStaleChunk ? RefreshCw : AlertTriangle}
      title={isStaleChunk ? "Pingpong has been updated" : "Something went wrong"}
    />
  );
};
