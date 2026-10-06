import * as Sentry from "@sentry/nestjs";

export const getSentryTraceFields = (): string[] => {
  if (!Sentry.isEnabled()) {
    return [];
  }

  return Object.entries(Sentry.getTraceData()).flat();
};
