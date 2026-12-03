import { useEffect } from "react";

const DEFAULT_TITLE = "Pingpong — Find your people. Keep the conversation moving.";

/** Sets the browser tab title as "<title> | Pingpong" while the calling page is mounted. */
export const useDocumentTitle = (title?: string) => {
  useEffect(() => {
    const previousTitle = document.title;
    document.title = title ? `${title} | Pingpong` : DEFAULT_TITLE;

    return () => {
      document.title = previousTitle;
    };
  }, [title]);
};
