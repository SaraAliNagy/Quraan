import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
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
import { AddMemberDto } from './dto/add-member.dto';
import { CreateGroupDto } from './dto/create-group.dto';
import { GroupQueryDto } from './dto/group-query.dto';
import { GroupSubmissionsQueryDto } from './dto/group-submissions-query.dto';
import { UpdateGroupDto } from './dto/update-group.dto';
import { GroupsDashboardService } from './groups-dashboard.service';
import { GroupsService } from './groups.service';

@ApiTags('Groups')
@ApiBearerAuth('JWT-auth')
@ApiHeader({
  name: 'x-language',
  required: false,
  description: 'Preferred response language. Supported values: en, ar. Defaults to en.',
})
@Controller('groups')
export class GroupsController {
  constructor(
    private readonly groupsService: GroupsService,
    private readonly dashboardService: GroupsDashboardService,
  ) {}

  // ── Owner: groups ───────────────────────────────────────────────────

  @Post()
  @Capabilities(SYSTEM_CAPABILITIES.GROUPS_MANAGE)
  @ApiOperation({ summary: 'Create a group (group owner).' })
  @ApiResponse({ status: 201, description: 'Group created successfully' })
  async create(@Body() dto: CreateGroupDto) {
    const group = await this.groupsService.createGroup(dto);
    return BaseResponseDto.success(group, 'groups.create.success');
  }

  @Get('mine')
  @Capabilities(SYSTEM_CAPABILITIES.GROUPS_MANAGE)
  @ApiOperation({ summary: 'List groups owned by the current user.' })
  listMine(@Query() query: GroupQueryDto) {
    return this.groupsService.listMyGroups(query);
  }

  // ── End user: discovery & memberships ───────────────────────────────

  @Get('discover')
  @ApiOperation({ summary: 'List groups the current user can request to join.' })
  discover(@Query() query: GroupQueryDto) {
    return this.groupsService.discover(query);
  }

  @Get('memberships/mine')
  @ApiOperation({ summary: 'List the current user\'s group memberships.' })
  async myMemberships() {
    const data = await this.groupsService.myMemberships();
    return BaseResponseDto.success(data, 'groups.memberships.success');
  }

  // ── Admin (IAM workspace) ───────────────────────────────────────────

  @Get('admin')
  @Capabilities(SYSTEM_CAPABILITIES.GROUPS_READ)
  @ApiOperation({ summary: 'List all groups across owners (admin).' })
  adminList(@Query() query: GroupQueryDto) {
    return this.groupsService.adminListGroups(query);
  }

  @Delete('admin/:id')
  @Capabilities(SYSTEM_CAPABILITIES.GROUPS_DELETE)
  @ApiOperation({ summary: 'Delete any group (admin).' })
  async adminDelete(@Param('id') id: string) {
    await this.groupsService.adminDeleteGroup(id);
    return BaseResponseDto.success(null, 'groups.delete.success');
  }

  @Get('invite/:code')
  @ApiOperation({ summary: 'Preview a group from an invite code.' })
  async invitePreview(@Param('code') code: string) {
    const data = await this.groupsService.getInvitePreview(code);
    return BaseResponseDto.success(data, 'groups.invite.preview.success');
  }

  @Post('invite/:code/join')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Join a group via an invite code (end user).' })
  async joinByInvite(@Param('code') code: string) {
    const data = await this.groupsService.joinByInvite(code);
    return BaseResponseDto.success(data, 'groups.invite.join.success');
  }

  // ── Owner: scoped dashboard ─────────────────────────────────────────

  @Get('dashboard/overview')
  @Capabilities(SYSTEM_CAPABILITIES.GROUPS_MANAGE)
  @ApiOperation({ summary: 'Group owner dashboard overview (scoped to own members).' })
  async dashboardOverview() {
    const data = await this.dashboardService.getOverview();
    return BaseResponseDto.success(data, 'groups.dashboard.overview.success');
  }

  @Get('dashboard/submissions')
  @Capabilities(SYSTEM_CAPABILITIES.GROUPS_MANAGE)
  @ApiOperation({ summary: 'Group owner dashboard submissions (scoped to own members).' })
  dashboardSubmissions(@Query() query: GroupSubmissionsQueryDto) {
    return this.dashboardService.getSubmissions(query);
  }

  // ── Owner: single group ─────────────────────────────────────────────

  @Get(':id')
  @Capabilities(SYSTEM_CAPABILITIES.GROUPS_MANAGE)
  @ApiOperation({ summary: 'Get an owned group by id.' })
  async getOne(@Param('id') id: string) {
    const group = await this.groupsService.getGroup(id);
    return BaseResponseDto.success(group, 'groups.get.success');
  }

  @Patch(':id')
  @Capabilities(SYSTEM_CAPABILITIES.GROUPS_MANAGE)
  @ApiOperation({ summary: 'Update an owned group.' })
  async update(@Param('id') id: string, @Body() dto: UpdateGroupDto) {
    const group = await this.groupsService.updateGroup(id, dto);
    return BaseResponseDto.success(group, 'groups.update.success');
  }

  @Delete(':id')
  @Capabilities(SYSTEM_CAPABILITIES.GROUPS_MANAGE)
  @ApiOperation({ summary: 'Delete an owned group.' })
  async remove(@Param('id') id: string) {
    await this.groupsService.deleteGroup(id);
    return BaseResponseDto.success(null, 'groups.delete.success');
  }

  // ── Owner: members ──────────────────────────────────────────────────

  @Post(':id/invite')
  @Capabilities(SYSTEM_CAPABILITIES.GROUPS_MANAGE)
  @ApiOperation({ summary: 'Generate (or rotate) the group invite code.' })
  async generateInvite(@Param('id') id: string) {
    const data = await this.groupsService.generateInvite(id);
    return BaseResponseDto.success(data, 'groups.invite.generate.success');
  }

  @Get(':id/members')
  @Capabilities(SYSTEM_CAPABILITIES.GROUPS_MANAGE)
  @ApiOperation({ summary: 'List active members of an owned group.' })
  async members(@Param('id') id: string) {
    const data = await this.groupsService.listMembers(id);
    return BaseResponseDto.success(data, 'groups.members.read.success');
  }

  @Post(':id/members')
  @Capabilities(SYSTEM_CAPABILITIES.GROUPS_MANAGE)
  @ApiOperation({ summary: 'Add an existing user to the group by email or phone.' })
  async addMember(@Param('id') id: string, @Body() dto: AddMemberDto) {
    const data = await this.groupsService.addMember(id, dto);
    return BaseResponseDto.success(data, 'groups.members.add.success');
  }

  @Delete(':id/members/:userId')
  @Capabilities(SYSTEM_CAPABILITIES.GROUPS_MANAGE)
  @ApiOperation({ summary: 'Remove a member from the group.' })
  async removeMember(@Param('id') id: string, @Param('userId') userId: string) {
    await this.groupsService.removeMember(id, userId);
    return BaseResponseDto.success(null, 'groups.members.remove.success');
  }

  @Get(':id/members/:userId/insights')
  @Capabilities(SYSTEM_CAPABILITIES.GROUPS_MANAGE)
  @ApiOperation({ summary: 'Quiz insights for a single group member.' })
  async memberInsights(
    @Param('id') id: string,
    @Param('userId') userId: string,
  ) {
    const data = await this.dashboardService.getMemberInsights(id, userId);
    return BaseResponseDto.success(data, 'groups.members.read.success');
  }

  // ── Owner: join requests ────────────────────────────────────────────

  @Get(':id/requests')
  @Capabilities(SYSTEM_CAPABILITIES.GROUPS_MANAGE)
  @ApiOperation({ summary: 'List pending join requests for an owned group.' })
  async requests(@Param('id') id: string) {
    const data = await this.groupsService.listRequests(id);
    return BaseResponseDto.success(data, 'groups.requests.read.success');
  }

  @Post(':id/requests/:membershipId/accept')
  @Capabilities(SYSTEM_CAPABILITIES.GROUPS_MANAGE)
  @ApiOperation({ summary: 'Accept a pending join request.' })
  async acceptRequest(
    @Param('id') id: string,
    @Param('membershipId') membershipId: string,
  ) {
    await this.groupsService.acceptRequest(id, membershipId);
    return BaseResponseDto.success(null, 'groups.requests.accept.success');
  }

  @Post(':id/requests/:membershipId/reject')
  @Capabilities(SYSTEM_CAPABILITIES.GROUPS_MANAGE)
  @ApiOperation({ summary: 'Reject a pending join request.' })
  async rejectRequest(
    @Param('id') id: string,
    @Param('membershipId') membershipId: string,
  ) {
    await this.groupsService.rejectRequest(id, membershipId);
    return BaseResponseDto.success(null, 'groups.requests.reject.success');
  }

  // ── End user: join / leave ──────────────────────────────────────────

  @Post(':id/join')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Request to join a group (end user).' })
  async join(@Param('id') id: string) {
    const data = await this.groupsService.requestJoin(id);
    return BaseResponseDto.success(data, 'groups.join.success');
  }

  @Delete(':id/leave')
  @ApiOperation({ summary: 'Leave a group / cancel a pending request (end user).' })
  async leave(@Param('id') id: string) {
    await this.groupsService.leave(id);
    return BaseResponseDto.success(null, 'groups.leave.success');
  }

  @Get(':id/stats')
  @ApiOperation({ summary: 'Statistics about a group, for an active member.' })
  async stats(@Param('id') id: string) {
    const data = await this.dashboardService.getJoinedGroupStats(id);
    return BaseResponseDto.success(data, 'groups.stats.success');
  }
}
