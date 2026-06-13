import { Body, Controller, Get, Patch } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiHeader,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { BaseResponseDto } from '@/common';
import { Capabilities } from '@/modules/auth/decorators/capabilities.decorator';
import { Public } from '@/modules/auth/decorators/public.decorator';
import { SYSTEM_CAPABILITIES } from '@/common/constants/iam.constant';
import { GeneralSettingsResponseDto } from './dto/general-settings-response.dto';
import { UpdateGeneralSettingsDto } from './dto/update-general-settings.dto';
import { SettingsService } from './settings.service';

@ApiTags('Settings')
@ApiHeader({
  name: 'x-language',
  required: false,
  description:
    'Preferred response language. Supported values: en, ar. Defaults to en.',
})
@Controller('settings')
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  @Get('general')
  @Public()
  @ApiOperation({
    summary: 'Get general application settings (public).',
    description:
      'Public endpoint exposing app-wide configuration consumed by end-user surfaces (e.g. allowed quiz filters and quiz length).',
  })
  @ApiResponse({
    status: 200,
    description: 'General settings retrieved successfully',
    type: GeneralSettingsResponseDto,
  })
  async getGeneral() {
    const settings = await this.settingsService.getGeneralSettings();
    return BaseResponseDto.success(settings, 'settings.general.read.success');
  }

  @Patch('general')
  @ApiBearerAuth('JWT-auth')
  @Capabilities(SYSTEM_CAPABILITIES.SETTINGS_UPDATE)
  @ApiOperation({ summary: 'Update general application settings.' })
  @ApiResponse({
    status: 200,
    description: 'General settings updated successfully',
    type: GeneralSettingsResponseDto,
  })
  async updateGeneral(@Body() dto: UpdateGeneralSettingsDto) {
    const settings = await this.settingsService.updateGeneralSettings(dto);
    return BaseResponseDto.success(settings, 'settings.general.update.success');
  }
}
