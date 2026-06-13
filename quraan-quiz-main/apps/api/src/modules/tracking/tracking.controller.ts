import { Body, Controller, HttpCode, HttpStatus, Post, Req } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { Request } from 'express';
import { Public } from '@/modules/auth/decorators/public.decorator';
import { TrackingService } from './tracking.service';

@ApiTags('Tracking')
@Controller('tracking')
export class TrackingController {
  constructor(private readonly trackingService: TrackingService) {}

  @Post('visit')
  @Public()
  @SkipThrottle()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Record a page view (public, fire-and-forget).' })
  async recordVisit(
    @Req() req: Request,
    @Body() body: { path?: string },
  ): Promise<void> {
    // Prefer X-Forwarded-For (set by Nginx in production), fall back to socket IP
    const forwarded = req.headers['x-forwarded-for'];
    const ip = (Array.isArray(forwarded) ? forwarded[0] : forwarded?.split(',')[0]?.trim()) ?? req.ip;
    await this.trackingService.recordVisit(ip, body?.path);
  }
}
