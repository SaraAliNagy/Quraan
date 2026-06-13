import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiHeader,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Request } from 'express';
import { BaseResponseDto } from '@/common/dtos/base-response.dto';
import { AuthenticatedRequest } from './interfaces/authenticated-request.interface';
import { AuthService } from './auth.service';
import { Public } from './decorators/public.decorator';
import { AuthResponseDto } from './dto/auth-response.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { GoogleAuthDto } from './dto/google-auth.dto';
import { LoginDto } from './dto/login.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { RegisterDto } from './dto/register.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';

@ApiTags('Authentication')
@ApiHeader({
  name: 'x-language',
  required: false,
  description: 'Preferred response language. Supported values: en, ar. Defaults to en.',
})
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Authenticate user and receive tokens' })
  @ApiResponse({ status: 200, description: 'Login successful', type: AuthResponseDto })
  @ApiResponse({ status: 401, description: 'Invalid credentials' })
  async login(
    @Body() loginDto: LoginDto,
    @Req() req: Request,
  ): Promise<BaseResponseDto<AuthResponseDto>> {
    const result = await this.authService.login(loginDto.identifier, loginDto.password, {
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    return BaseResponseDto.success(result, 'auth.login.success');
  }

  @Public()
  @Post('register')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Register and receive tokens' })
  @ApiResponse({ status: 200, description: 'Registration successful', type: AuthResponseDto })
  async register(
    @Body() registerDto: RegisterDto,
    @Req() req: Request,
  ): Promise<BaseResponseDto<AuthResponseDto>> {
    const result = await this.authService.register(
      {
        name: registerDto.name,
        phone: registerDto.phone,
        email: registerDto.email,
        password: registerDto.password,
      },
      {
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
      },
    );

    return BaseResponseDto.success(result, 'auth.login.success');
  }

  @Public()
  @Post('google')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Sign in or register with Google ID token' })
  @ApiResponse({ status: 200, description: 'Google sign-in successful', type: AuthResponseDto })
  @ApiResponse({ status: 400, description: 'Invalid Google ID token' })
  async googleAuth(
    @Body() googleAuthDto: GoogleAuthDto,
    @Req() req: Request,
  ): Promise<BaseResponseDto<AuthResponseDto>> {
    const result = await this.authService.googleAuth(googleAuthDto.accessToken, {
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    return BaseResponseDto.success(result, 'auth.login.success');
  }

  @Public()
  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 3, ttl: 10_800_000 } }) // 3 per 3 hours per IP
  @ApiOperation({ summary: 'Request a password reset email' })
  @ApiResponse({ status: 200, description: 'If the email exists a reset link has been sent' })
  @ApiResponse({ status: 429, description: 'Too many requests' })
  async forgotPassword(
    @Body() dto: ForgotPasswordDto,
  ): Promise<BaseResponseDto<null>> {
    await this.authService.forgotPassword(dto.email);
    return BaseResponseDto.success(null, 'auth.forgotPassword.success');
  }

  @Public()
  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 3, ttl: 10_800_000 } }) // 3 per 3 hours per IP
  @ApiOperation({ summary: 'Reset password using the token from the email link' })
  @ApiResponse({ status: 200, description: 'Password updated successfully' })
  @ApiResponse({ status: 400, description: 'Token is invalid or expired' })
  @ApiResponse({ status: 429, description: 'Too many requests' })
  async resetPassword(
    @Body() dto: ResetPasswordDto,
  ): Promise<BaseResponseDto<null>> {
    await this.authService.resetPassword(dto.token, dto.password);
    return BaseResponseDto.success(null, 'auth.resetPassword.success');
  }

  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Refresh access token using refresh token' })
  @ApiResponse({ status: 200, description: 'Token refreshed successfully', type: AuthResponseDto })
  @ApiResponse({ status: 401, description: 'Invalid or expired refresh token' })
  async refresh(
    @Body() refreshTokenDto: RefreshTokenDto,
    @Req() req: Request,
  ): Promise<BaseResponseDto<AuthResponseDto>> {
    const result = await this.authService.refresh(refreshTokenDto.refreshToken, {
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    return BaseResponseDto.success(result, 'auth.refresh.success');
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Logout and revoke refresh token' })
  @ApiResponse({ status: 200, description: 'Logout successful' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async logout(
    @Body() refreshTokenDto: RefreshTokenDto,
  ): Promise<BaseResponseDto<null>> {
    await this.authService.logout(refreshTokenDto.refreshToken);
    return BaseResponseDto.success(null, 'auth.logout.success');
  }

  @Post('logout-all')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Logout from all devices' })
  @ApiResponse({ status: 200, description: 'All sessions revoked' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async logoutAll(
    @Req() req: AuthenticatedRequest,
  ): Promise<BaseResponseDto<null>> {
    await this.authService.logoutAll(req.user.sub);
    return BaseResponseDto.success(null, 'auth.logoutAll.success');
  }

  @Get('me')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current authenticated user' })
  @ApiResponse({ status: 200, description: 'Current user data' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async me(@Req() req: AuthenticatedRequest): Promise<BaseResponseDto<unknown>> {
    const user = await this.authService.getMe(req.user.sub);
    return BaseResponseDto.success(user, 'auth.me.success');
  }
}
