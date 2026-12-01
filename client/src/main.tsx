import "./instrument";
import * as Sentry from "@sentry/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Toaster } from "react-hot-toast";
import { RouterProvider } from "react-router-dom";
import { StorageNotice } from "./components/privacy";
import { appRouter } from "./routes/route";
import "./index.css";

const client = new QueryClient();
const router = appRouter;

createRoot(document.getElementById("root")!, {
  onUncaughtError: Sentry.reactErrorHandler(),
  onCaughtError: Sentry.reactErrorHandler(),
  onRecoverableError: Sentry.reactErrorHandler(),
}).render(
  <StrictMode>
    <QueryClientProvider client={client}>
      <Toaster position="top-center" />
      <RouterProvider router={router} />
      <StorageNotice />
    </QueryClientProvider>
  </StrictMode>,
);
