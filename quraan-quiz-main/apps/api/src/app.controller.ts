import {
  Controller,
  Get,
  Inject,
  HttpCode,
  HttpStatus,
  Res,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { ApiHeader } from '@nestjs/swagger';
import { ConfigService } from '@nestjs/config';
import { InjectConnection } from '@nestjs/mongoose';
import { Connection } from 'mongoose';
import { Response } from 'express';
import Redis from 'ioredis';
import { Public } from './modules/auth/decorators/public.decorator';
import { SkipAudit } from './common/decorators/skip-audit.decorator';
import { REDIS_CLIENT } from './database/redis.module';
import { LocalizationService } from './common/i18n/localization.service';

/**
 * AppController
 *
 * Application-level endpoints: health checks and probes.
 *
 * THREE ENDPOINTS FOR THREE CONCERNS:
 *
 * 1. GET /health — Full diagnostic for operators and dashboards.
 *    Returns detailed status of all dependencies (MongoDB, Redis, memory).
 *    Response status: 200 if healthy/degraded, 503 if unhealthy.
 *
 * 2. GET /ready — Readiness probe for orchestrators (Kubernetes, ECS).
 *    "Can this instance accept traffic?" Checks critical dependencies.
 *    If not ready, the orchestrator stops routing traffic to this instance.
 *
 * 3. GET /live — Liveness probe for orchestrators.
 *    "Is this process alive?" Always returns 200 if the app can respond.
 *    If this fails, the orchestrator restarts the container.
 *
 * WHY NOT BaseResponseDto:
 * Health endpoints are consumed by load balancers and orchestrators that
 * parse the response directly. Wrapping in { success, data, message }
 * would require the orchestrator to dig into nested fields. Health
 * endpoints intentionally use their own flat structure.
 *
 * ALL ENDPOINTS ARE @Public() AND @SkipAudit():
 * - Kubernetes probes don't send JWT tokens
 * - Health checks shouldn't generate audit log noise
 */

interface DependencyStatus {
  status: 'healthy' | 'unhealthy';
  responseTime?: number;
  message?: string;
}

interface MemoryStatus {
  status: 'healthy' | 'warning';
  usage: {
    heapUsed: string;
    heapTotal: string;
    rss: string;
  };
  percentage: number;
}

interface HealthResponse {
  status: 'healthy' | 'unhealthy' | 'degraded';
  timestamp: string;
  uptime: number;
  environment: string;
  dependencies: {
    database: DependencyStatus;
    redis: DependencyStatus;
    memory: MemoryStatus;
  };
}

@ApiTags('App')
@ApiHeader({
  name: 'x-language',
  required: false,
  description: 'Preferred response language. Supported values: en, ar. Defaults to en.',
})
@Controller()
@Public()
@SkipAudit()
export class AppController {
  constructor(
    @InjectConnection() private readonly mongoConnection: Connection,
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
    private readonly configService: ConfigService,
  ) {}

  @Get('health')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Full application health check' })
  @ApiResponse({ status: 200, description: 'Application is healthy or degraded' })
  @ApiResponse({ status: 503, description: 'Application is unhealthy' })
  async getHealth(@Res({ passthrough: true }) res: Response): Promise<HealthResponse> {
    const [databaseStatus, redisStatus] = await Promise.all([
      this.checkDatabase(),
      this.checkRedis(),
    ]);
    const memoryStatus = this.checkMemory();

    const overallStatus = this.determineOverallStatus(
      databaseStatus,
      redisStatus,
      memoryStatus,
    );

    // Return 503 if unhealthy so load balancers can act on it
    if (overallStatus === 'unhealthy') {
      res.status(HttpStatus.SERVICE_UNAVAILABLE);
    }

    return {
      status: overallStatus,
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      environment: this.configService.getOrThrow<string>('app.env'),
      dependencies: {
        database: databaseStatus,
        redis: redisStatus,
        memory: memoryStatus,
      },
    };
  }

  @Get('ready')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Readiness probe — can this instance accept traffic?' })
  @ApiResponse({ status: 200, description: 'Application is ready' })
  @ApiResponse({ status: 503, description: 'Application is not ready' })
  async getReady(
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ ready: boolean; message: string }> {
    // Readiness requires the database — without it, the app can't serve requests
    const dbStatus = await this.checkDatabase();

    if (dbStatus.status === 'unhealthy') {
      res.status(HttpStatus.SERVICE_UNAVAILABLE);
      return {
        ready: false,
        message: LocalizationService.t('app.ready.databaseNotReady'),
      };
    }

    return {
      ready: true,
      message: LocalizationService.t('app.ready.acceptingTraffic'),
    };
  }

  @Get('live')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Liveness probe — is this process alive?' })
  @ApiResponse({ status: 200, description: 'Application is alive' })
  async getLive(): Promise<{ alive: boolean }> {
    // If this endpoint responds, the process is alive.
    // No dependency checks — liveness is about the process, not its dependencies.
    return { alive: true };
  }

  // ── Dependency Checks ──────────────────────────────────────────────

  /**
   * Check MongoDB connectivity with an actual ping.
   *
   * readyState alone isn't sufficient — a connection can report as
   * "connected" but be unresponsive (network partition, high load).
   * The ping verifies end-to-end connectivity.
   */
  private async checkDatabase(): Promise<DependencyStatus> {
    const start = Date.now();
    try {
      if (this.mongoConnection.readyState !== 1) {
        return {
          status: 'unhealthy',
          message: LocalizationService.t('app.health.connectionState', {
            state: this.getMongoStateName(this.mongoConnection.readyState),
          }),
        };
      }

      await this.mongoConnection.db?.admin().ping();
      return {
        status: 'healthy',
        responseTime: Date.now() - start,
        message: LocalizationService.t('app.health.connectedAndResponsive'),
      };
    } catch (error) {
      return {
        status: 'unhealthy',
        responseTime: Date.now() - start,
        message: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Check Redis connectivity with a PING command.
   *
   * Redis returns "PONG" on successful PING. If the connection is
   * down or in a reconnecting state, this will throw/timeout.
   */
  private async checkRedis(): Promise<DependencyStatus> {
    const start = Date.now();
    try {
      const result = await this.redis.ping();
      return {
        status: result === 'PONG' ? 'healthy' : 'unhealthy',
        responseTime: Date.now() - start,
        message:
          result === 'PONG'
            ? LocalizationService.t('app.health.connectedAndResponsive')
            : LocalizationService.t('app.health.unexpectedRedisResponse', {
                result,
              }),
      };
    } catch (error) {
      return {
        status: 'unhealthy',
        responseTime: Date.now() - start,
        message: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Check memory usage.
   *
   * Heap percentage above 90% triggers a warning — this is a leading
   * indicator of memory leaks or under-provisioned instances.
   */
  private checkMemory(): MemoryStatus {
    const mem = process.memoryUsage();
    const percentage = parseFloat(
      ((mem.heapUsed / mem.heapTotal) * 100).toFixed(2),
    );

    const formatMB = (bytes: number) =>
      `${(bytes / 1024 / 1024).toFixed(2)} MB`;

    return {
      status: percentage > 90 ? 'warning' : 'healthy',
      usage: {
        heapUsed: formatMB(mem.heapUsed),
        heapTotal: formatMB(mem.heapTotal),
        rss: formatMB(mem.rss),
      },
      percentage,
    };
  }

  // ── Helpers ────────────────────────────────────────────────────────

  /**
   * Determine overall status from all dependency checks.
   *
   * Rules:
   * - Database unhealthy → overall UNHEALTHY (can't function without DB)
   * - Redis unhealthy → overall DEGRADED (can function, but impaired)
   * - Memory warning → overall DEGRADED
   * - Everything else → HEALTHY
   */
  private determineOverallStatus(
    db: DependencyStatus,
    redis: DependencyStatus,
    memory: MemoryStatus,
  ): 'healthy' | 'unhealthy' | 'degraded' {
    if (db.status === 'unhealthy') return 'unhealthy';
    if (redis.status === 'unhealthy') return 'degraded';
    if (memory.status === 'warning') return 'degraded';
    return 'healthy';
  }

  private getMongoStateName(state: number): string {
    const names: Record<number, string> = {
      0: 'disconnected',
      1: 'connected',
      2: 'connecting',
      3: 'disconnecting',
    };
    return names[state] || 'unknown';
  }
}
