import * as Sentry from "@sentry/nestjs";
import dotenv from "dotenv";

const nodeEnvironment = process.env.NODE_ENV || "development";
dotenv.config({
  path: [`.env.${nodeEnvironment}.local`, `.env.${nodeEnvironment}`],
});

const dsn = process.env.SENTRY_NESTJS_DSN || process.env.SENTRY_DSN;

const parseSampleRate = (value: string | undefined, fallback: number) => {
  const sampleRate = Number(value ?? fallback);
  return Number.isFinite(sampleRate) && sampleRate >= 0 && sampleRate <= 1 ? sampleRate : fallback;
};

if (dsn) {
  Sentry.init({
    dsn,
    environment: process.env.SENTRY_ENVIRONMENT || process.env.NODE_ENV || "development",
    release: process.env.SENTRY_RELEASE || undefined,
    tracesSampleRate: parseSampleRate(process.env.SENTRY_TRACES_SAMPLE_RATE, 1),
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
