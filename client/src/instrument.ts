import * as Sentry from "@sentry/react";
import { useEffect } from "react";
import {
  createRoutesFromChildren,
  matchRoutes,
  useLocation,
  useNavigationType,
} from "react-router-dom";

const dsn = import.meta.env.VITE_SENTRY_DSN;

if (dsn) {
  const configuredTraceSampleRate = Number(import.meta.env.VITE_SENTRY_TRACES_SAMPLE_RATE ?? "1");
  const tracesSampleRate =
    Number.isFinite(configuredTraceSampleRate) &&
    configuredTraceSampleRate >= 0 &&
    configuredTraceSampleRate <= 1
      ? configuredTraceSampleRate
      : 1;

  Sentry.init({
    dsn,
    environment: import.meta.env.VITE_SENTRY_ENVIRONMENT || import.meta.env.MODE,
    release: import.meta.env.VITE_SENTRY_RELEASE || undefined,
    integrations: [
      Sentry.reactRouterBrowserTracingIntegration({
        useEffect,
        useLocation,
        useNavigationType,
        createRoutesFromChildren,
        matchRoutes,
      }),
      Sentry.feedbackIntegration({
        id: "sentry-feedback",
        autoInject: false,
        colorScheme: "light",
        enableScreenshot: false,
        showBranding: false,
        formTitle: "Share feedback or report an issue",
        messageLabel: "What happened?",
        messagePlaceholder:
          "Tell us what you noticed, what you expected, and how we can reproduce it.",
        submitButtonLabel: "Send report",
        successMessageText: "Thanks — your report was sent.",
        themeLight: {
          foreground: "#0b1c30",
          background: "#ffffff",
          accentForeground: "#ffffff",
          accentBackground: "#3525cd",
          successColor: "#006e4b",
          errorColor: "#ae3115",
          boxShadow: "0 18px 55px rgba(11, 28, 48, 0.18)",
          outline: "2px solid rgba(53, 37, 205, 0.35)",
        },
      }),
    ],
    tracesSampleRate,
    tracePropagationTargets: [import.meta.env.VITE_API_BASE_URL || "http://localhost:3000/api"],
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpHeaders: false,
      httpBodies: [],
      urlQueryParams: false,
      graphQL: { document: false, variables: false },
      genAI: { inputs: false, outputs: false },
      databaseQueryData: false,
      queues: false,
      stackFrameVariables: false,
    },
  });
}
