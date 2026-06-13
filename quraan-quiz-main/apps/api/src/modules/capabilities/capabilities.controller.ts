import {
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Query,
  Body,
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
import { CapabilitiesService } from './capabilities.service';
import { CapabilityQueryDto } from './dto/capability-query.dto';
import { UpdateCapabilityDto } from './dto/update-capability.dto';

@ApiTags('Capabilities')
@ApiBearerAuth('JWT-auth')
@ApiHeader({
  name: 'x-language',
  required: false,
  description: 'Preferred response language. Supported values: en, ar. Defaults to en.',
})
@Controller('capabilities')
export class CapabilitiesController {
  constructor(
    private readonly capabilitiesService: CapabilitiesService,
  ) {}

  @Get()
  @Capabilities('capabilities.read')
  @ApiOperation({ summary: 'List capabilities' })
  @ApiResponse({ status: 200, description: 'Capabilities retrieved successfully' })
  findAll(@Query() query: CapabilityQueryDto) {
    return this.capabilitiesService.findAll(query);
  }

  @Get(':id')
  @Capabilities('capabilities.read')
  @ApiOperation({ summary: 'Get capability by ID' })
  @ApiResponse({ status: 200, description: 'Capability retrieved successfully' })
  async findOne(@Param('id') id: string) {
    const capability = await this.capabilitiesService.findOne(id);
    return BaseResponseDto.success(capability, 'capabilities.get.success');
  }

  @Patch(':id')
  @Capabilities('capabilities.update')
  @ApiOperation({ summary: 'Update capability' })
  @ApiResponse({ status: 200, description: 'Capability updated successfully' })
  async update(@Param('id') id: string, @Body() dto: UpdateCapabilityDto) {
    const capability = await this.capabilitiesService.update(id, dto);
    return BaseResponseDto.success(capability, 'capabilities.update.success');
  }

  @Delete(':id')
  @Capabilities('capabilities.delete')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete capability' })
  @ApiResponse({ status: 200, description: 'Capability deleted successfully' })
  async remove(@Param('id') id: string) {
    const capability = await this.capabilitiesService.remove(id);
    return BaseResponseDto.success(capability, 'capabilities.delete.success');
  }
}
