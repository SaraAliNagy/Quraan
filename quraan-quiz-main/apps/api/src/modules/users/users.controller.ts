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
import { Capabilities } from '@/modules/auth/decorators/capabilities.decorator';
import { AdminResetPasswordDto } from './dto/admin-reset-password.dto';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UserQueryDto } from './dto/user-query.dto';
import { UsersService } from './users.service';

@ApiTags('Users')
@ApiBearerAuth('JWT-auth')
@ApiHeader({
  name: 'x-language',
  required: false,
  description: 'Preferred response language. Supported values: en, ar. Defaults to en.',
})
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @Capabilities('users.read')
  @ApiOperation({ summary: 'List users' })
  @ApiResponse({ status: 200, description: 'Users retrieved successfully' })
  findAll(@Query() query: UserQueryDto) {
    return this.usersService.findAll(query);
  }

  @Get(':id')
  @Capabilities('users.read')
  @ApiOperation({ summary: 'Get user by ID' })
  @ApiResponse({ status: 200, description: 'User retrieved successfully' })
  async findOne(@Param('id') id: string) {
    const user = await this.usersService.findOne(id);
    return BaseResponseDto.success(user, 'users.get.success');
  }

  @Post()
  @Capabilities('users.create')
  @ApiOperation({ summary: 'Create user' })
  @ApiResponse({ status: 201, description: 'User created successfully' })
  async create(@Body() dto: CreateUserDto) {
    const user = await this.usersService.create(dto);
    return BaseResponseDto.success(user, 'users.create.success');
  }

  @Patch(':id')
  @Capabilities('users.update')
  @ApiOperation({ summary: 'Update user' })
  @ApiResponse({ status: 200, description: 'User updated successfully' })
  async update(@Param('id') id: string, @Body() dto: UpdateUserDto) {
    const user = await this.usersService.update(id, dto);
    return BaseResponseDto.success(user, 'users.update.success');
  }

  @Delete(':id')
  @Capabilities('users.delete')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Soft delete user' })
  @ApiResponse({ status: 200, description: 'User deleted successfully' })
  async remove(@Param('id') id: string) {
    const user = await this.usersService.remove(id);
    return BaseResponseDto.success(user, 'users.delete.success');
  }

  @Patch(':id/reset-password')
  @Capabilities('users.update')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Admin reset a user password' })
  @ApiResponse({ status: 200, description: 'Password reset successfully' })
  async resetPassword(@Param('id') id: string, @Body() dto: AdminResetPasswordDto) {
    await this.usersService.resetPassword(id, dto.newPassword);
    return BaseResponseDto.success(null, 'users.resetPassword.success');
  }

  @Post(':id/restore')
  @Capabilities('users.restore')
  @ApiOperation({ summary: 'Restore soft-deleted user' })
  @ApiResponse({ status: 200, description: 'User restored successfully' })
  async restore(@Param('id') id: string) {
    const user = await this.usersService.restore(id);
    return BaseResponseDto.success(user, 'users.restore.success');
  }
}
