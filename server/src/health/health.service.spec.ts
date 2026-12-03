import { HealthService } from "./health.service";

describe("HealthService", () => {
  const prisma = { $queryRaw: jest.fn() };
  const redis = { ping: jest.fn() };
  let service: HealthService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new HealthService(prisma as never, redis as never);
  });

  it("reports ok when PostgreSQL and Redis respond", async () => {
    prisma.$queryRaw.mockResolvedValue([{ "?column?": 1 }]);
    redis.ping.mockResolvedValue("PONG");

    await expect(service.check()).resolves.toEqual({
      status: "ok",
      checks: { database: "up", redis: "up" },
    });
  });

  it("reports an error when a dependency is unreachable", async () => {
    prisma.$queryRaw.mockRejectedValue(new Error("connection refused"));
    redis.ping.mockResolvedValue("PONG");

    await expect(service.check()).resolves.toEqual({
      status: "error",
      checks: { database: "down", redis: "up" },
    });
  });
});
