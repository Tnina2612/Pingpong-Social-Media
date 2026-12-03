type Environment = Record<string, unknown>;

const MIN_SECRET_LENGTH = 32;

const REQUIRED_IN_PRODUCTION = [
  "DATABASE_URL",
  "CLIENT_URL",
  "SERVER_URL",
  "JWT_ACCESS_SECRET",
  "JWT_REFRESH_SECRET",
  "GOOGLE_CLIENT_ID",
  "GOOGLE_CLIENT_SECRET",
  "GOOGLE_CALLBACK_URL",
  "MEDIASOUP_ANNOUNCED_IP",
] as const;

const PLACEHOLDER_PATTERN = /^(your[_-]|replace[_-]with|changeme|change-me)/i;

const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");

/**
 * Fails fast when a production deployment is missing configuration that would
 * otherwise surface later as forged tokens, broken OAuth, or unreachable media.
 * Development and test environments are returned unchanged.
 */
export const validateEnvironment = (config: Environment): Environment => {
  if (text(config.NODE_ENV) !== "production") return config;

  const problems: string[] = [];

  for (const key of REQUIRED_IN_PRODUCTION) {
    const value = text(config[key]);
    if (!value) problems.push(`${key} is required`);
    else if (PLACEHOLDER_PATTERN.test(value)) problems.push(`${key} still contains a placeholder`);
  }

  for (const key of ["JWT_ACCESS_SECRET", "JWT_REFRESH_SECRET"]) {
    const value = text(config[key]);
    if (value && value.length < MIN_SECRET_LENGTH) {
      problems.push(`${key} must be at least ${MIN_SECRET_LENGTH} characters`);
    }
  }

  const accessSecret = text(config.JWT_ACCESS_SECRET);
  if (accessSecret && accessSecret === text(config.JWT_REFRESH_SECRET)) {
    problems.push("JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must be different");
  }

  for (const origin of text(config.CLIENT_URL).split(",").filter(Boolean)) {
    if (!origin.trim().startsWith("https://")) {
      problems.push(`CLIENT_URL origin "${origin.trim()}" must use https://`);
    }
  }

  if (problems.length > 0) {
    throw new Error(`Invalid production environment:\n- ${problems.join("\n- ")}`);
  }

  return config;
};
