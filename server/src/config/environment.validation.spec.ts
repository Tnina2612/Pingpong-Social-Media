import { validateEnvironment } from "./environment.validation";

const productionEnvironment = {
  NODE_ENV: "production",
  DATABASE_URL: "postgresql://pingpong:secret@postgres:5432/pingpong",
  CLIENT_URL: "https://pingpong.example.org",
  SERVER_URL: "https://pingpong.example.org/api",
  JWT_ACCESS_SECRET: "a".repeat(48),
  JWT_REFRESH_SECRET: "b".repeat(48),
  GOOGLE_CLIENT_ID: "client-id.apps.googleusercontent.com",
  GOOGLE_CLIENT_SECRET: "google-secret",
  GOOGLE_CALLBACK_URL: "https://pingpong.example.org/api/auth/google/callback",
  MEDIASOUP_ANNOUNCED_IP: "203.0.113.20",
};

describe("validateEnvironment", () => {
  it("returns development configuration unchanged", () => {
    const config = { NODE_ENV: "development" };
    expect(validateEnvironment(config)).toBe(config);
  });

  it("accepts a complete production configuration", () => {
    expect(validateEnvironment(productionEnvironment)).toBe(productionEnvironment);
  });

  it("rejects missing values, weak or shared secrets, placeholders, and insecure origins", () => {
    const run = () =>
      validateEnvironment({
        ...productionEnvironment,
        DATABASE_URL: "",
        JWT_ACCESS_SECRET: "short",
        JWT_REFRESH_SECRET: "short",
        GOOGLE_CLIENT_SECRET: "your_google_client_secret",
        CLIENT_URL: "http://pingpong.example.org",
      });

    expect(run).toThrow("DATABASE_URL is required");
    expect(run).toThrow("JWT_ACCESS_SECRET must be at least 32 characters");
    expect(run).toThrow("JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must be different");
    expect(run).toThrow("GOOGLE_CLIENT_SECRET still contains a placeholder");
    expect(run).toThrow('CLIENT_URL origin "http://pingpong.example.org" must use https://');
  });
});
