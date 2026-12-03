import { Controller, Get, HttpCode, HttpStatus, Res } from "@nestjs/common";
import { ApiOperation, ApiResponse, ApiTags } from "@nestjs/swagger";
import { SkipThrottle } from "@nestjs/throttler";
import type { Response } from "express";
import { HealthService } from "./health.service";

@ApiTags("Health")
@SkipThrottle()
@Controller("health")
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  // GET /api/health
  @ApiOperation({
    summary: "Readiness check",
    description: "Reports whether the API can reach PostgreSQL and Redis.",
  })
  @ApiResponse({ status: 200, description: "All dependencies are reachable" })
  @ApiResponse({ status: 503, description: "At least one dependency is unavailable" })
  @Get()
  @HttpCode(HttpStatus.OK)
  async check(@Res({ passthrough: true }) res: Response) {
    const report = await this.healthService.check();
    if (report.status !== "ok") res.status(HttpStatus.SERVICE_UNAVAILABLE);
    return report;
  }
}
