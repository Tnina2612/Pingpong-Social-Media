import { Inject, Injectable, Logger } from "@nestjs/common";
import type Redis from "ioredis";
import { PrismaService } from "src/prisma/prisma.service";

type DependencyStatus = "up" | "down";

export type HealthReport = {
  status: "ok" | "error";
  checks: { database: DependencyStatus; redis: DependencyStatus };
};

const CHECK_TIMEOUT_MS = 2000;

const withTimeout = async <T>(promise: Promise<T>) => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("Health check timed out")), CHECK_TIMEOUT_MS);
  });
  try {
    return await Promise.race([promise, timeout]);
  } finally {
    clearTimeout(timer);
  }
};

@Injectable()
export class HealthService {
  private readonly logger = new Logger(HealthService.name);

  constructor(
    private readonly prisma: PrismaService,
    @Inject("REDIS") private readonly redis: Redis,
  ) {}

  async check(): Promise<HealthReport> {
    const [database, redis] = await Promise.all([
      this.probe("database", () => this.prisma.$queryRaw`SELECT 1`),
      this.probe("redis", () => this.redis.ping()),
    ]);

    return {
      status: database === "up" && redis === "up" ? "ok" : "error",
      checks: { database, redis },
    };
  }

  private async probe(name: string, run: () => Promise<unknown>): Promise<DependencyStatus> {
    try {
      await withTimeout(run());
      return "up";
    } catch (error) {
      this.logger.warn(`${name} health check failed: ${(error as Error).message}`);
      return "down";
    }
  }
}
