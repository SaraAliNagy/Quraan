import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiHeader,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { BaseResponseDto } from '@/common';
import { SYSTEM_CAPABILITIES } from '@/common/constants/iam.constant';
import { Capabilities } from '@/modules/auth/decorators/capabilities.decorator';
import { ApplicationQueryDto } from './dto/application-query.dto';
import { CreateApplicationDto } from './dto/create-application.dto';
import { ReviewApplicationDto } from './dto/review-application.dto';
import { GroupOwnerApplicationsService } from './group-owner-applications.service';

@ApiTags('Group Owner Applications')
@ApiBearerAuth('JWT-auth')
@ApiHeader({
  name: 'x-language',
  required: false,
  description: 'Preferred response language. Supported values: en, ar. Defaults to en.',
})
@Controller('group-owner-applications')
export class GroupOwnerApplicationsController {
  constructor(private readonly service: GroupOwnerApplicationsService) {}

  @Post()
  @ApiOperation({ summary: 'Apply to become a group owner (end user).' })
  @ApiResponse({ status: 201, description: 'Application submitted successfully' })
  async apply(@Body() dto: CreateApplicationDto) {
    const data = await this.service.apply(dto);
    return BaseResponseDto.success(data, 'groupApplications.create.success');
  }

  @Get('mine')
  @ApiOperation({ summary: 'List the current user\'s applications.' })
  async listMine() {
    const data = await this.service.listMine();
    return BaseResponseDto.success(data, 'groupApplications.read.success');
  }

  @Get()
  @Capabilities(SYSTEM_CAPABILITIES.GROUP_APPLICATIONS_REVIEW)
  @ApiOperation({ summary: 'List group owner applications (admin).' })
  list(@Query() query: ApplicationQueryDto) {
    return this.service.list(query);
  }

  @Post(':id/approve')
  @Capabilities(SYSTEM_CAPABILITIES.GROUP_APPLICATIONS_REVIEW)
  @ApiOperation({ summary: 'Approve an application — promotes the user to group owner.' })
  async approve(@Param('id') id: string, @Body() dto: ReviewApplicationDto) {
    const data = await this.service.approve(id, dto);
    return BaseResponseDto.success(data, 'groupApplications.approve.success');
  }

  @Post(':id/reject')
  @Capabilities(SYSTEM_CAPABILITIES.GROUP_APPLICATIONS_REVIEW)
  @ApiOperation({ summary: 'Reject an application (admin).' })
  async reject(@Param('id') id: string, @Body() dto: ReviewApplicationDto) {
    const data = await this.service.reject(id, dto);
    return BaseResponseDto.success(data, 'groupApplications.reject.success');
  }
}
