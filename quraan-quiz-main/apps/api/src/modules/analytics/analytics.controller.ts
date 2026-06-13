import { Controller, Get } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiHeader,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { BaseResponseDto } from '@/common';
import { SYSTEM_CAPABILITIES } from '@/common/constants/iam.constant';
import { Capabilities } from '@/modules/auth/decorators/capabilities.decorator';
import { AnalyticsService } from './analytics.service';

@ApiTags('Analytics')
@ApiBearerAuth()
@ApiHeader({
  name: 'x-language',
  required: false,
  description: 'Preferred response language. Supported values: en, ar. Defaults to en.',
})
@Controller('analytics')
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get('overview')
  @Capabilities(SYSTEM_CAPABILITIES.ANALYTICS_READ)
  @ApiOperation({ summary: 'Get dashboard overview KPIs.' })
  async getOverview() {
    const data = await this.analyticsService.getOverview();
    return BaseResponseDto.success(data, 'common.operationSuccess');
  }

  @Get('submissions')
  @Capabilities(SYSTEM_CAPABILITIES.ANALYTICS_READ)
  @ApiOperation({ summary: 'Get submissions analytics (30-day trend, score distribution, top users).' })
  async getSubmissions() {
    const data = await this.analyticsService.getSubmissionsAnalytics();
    return BaseResponseDto.success(data, 'common.operationSuccess');
  }

  @Get('users')
  @Capabilities(SYSTEM_CAPABILITIES.ANALYTICS_READ)
  @ApiOperation({ summary: 'Get users analytics (registrations, countries, auth methods, roles).' })
  async getUsers() {
    const data = await this.analyticsService.getUsersAnalytics();
    return BaseResponseDto.success(data, 'common.operationSuccess');
  }

  @Get('questions')
  @Capabilities(SYSTEM_CAPABILITIES.ANALYTICS_READ)
  @ApiOperation({ summary: 'Get questions analytics (by level, format, type, part, surah).' })
  async getQuestions() {
    const data = await this.analyticsService.getQuestionsAnalytics();
    return BaseResponseDto.success(data, 'common.operationSuccess');
  }

  @Get('groups')
  @Capabilities(SYSTEM_CAPABILITIES.ANALYTICS_READ)
  @ApiOperation({ summary: 'Get groups analytics (totals, growth, top groups, distribution, applications).' })
  async getGroups() {
    const data = await this.analyticsService.getGroupsAnalytics();
    return BaseResponseDto.success(data, 'common.operationSuccess');
  }
}
