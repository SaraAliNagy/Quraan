import {
  ConflictException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
  UnauthorizedException,
  BadRequestException,
  Inject,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import { parsePhoneNumber } from 'libphonenumber-js/min';
import type Redis from 'ioredis';
import { REDIS_CLIENT } from '@/database/redis.module';
import { MailService } from '@/modules/mail/mail.service';
import { AuditLogService } from '@/modules/audit-log';
import { AuditAction } from '@/common/constants/audit-actions.constant';
import { ErrorCode } from '@/common/constants/error-codes.constant';
import { SYSTEM_ROLE_SLUGS } from '@/common/constants/iam.constant';
import { IRole } from '@/modules/roles/interfaces/role.interface';
import { RolesRepository } from '@/modules/roles/roles.repository';
import { IUser, IUserWithPassword } from '@/modules/users/interfaces/user.interface';
import { UsersRepository } from '@/modules/users/users.repository';
import { RequestContextService } from '@/common/context/request-context.service';
import { Session, SessionDocument } from './schemas/session.schema';
import {
  AuthenticatedUser,
  IAuthService,
  RegisterInput,
  TokenResponse,
} from './interfaces/auth.interface';
import { JwtPayload } from './interfaces/jwt-payload.interface';

@Injectable()
export class AuthService implements IAuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly BCRYPT_SALT_ROUNDS = 12;

  private readonly RESET_TOKEN_TTL = 900; // 15 minutes
  private readonly RESET_KEY_PREFIX = 'pwd_reset:';

  constructor(
    @InjectModel(Session.name) private readonly sessionModel: Model<SessionDocument>,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly usersRepository: UsersRepository,
    private readonly rolesRepository: RolesRepository,
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
    private readonly mailService: MailService,
    private readonly auditLogService: AuditLogService,
  ) {}

  async login(
    identifier: string,
    password: string,
    metadata?: { ipAddress?: string; userAgent?: string },
  ): Promise<TokenResponse> {
    const user = await this.usersRepository.findByIdentifier(identifier);
    if (!user) {
      throw new UnauthorizedException({
        errorCode: ErrorCode.INVALID_CREDENTIALS,
        message: 'errors.auth.invalidCredentials',
      });
    }

    this.assertUserEnabled(user);

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException({
        errorCode: ErrorCode.INVALID_CREDENTIALS,
        message: 'errors.auth.invalidCredentials',
      });
    }

    const authUser = this.buildAuthenticatedUser(user);
    const tokens = await this.generateTokens(authUser);
    await this.createSession(authUser.id, tokens.refreshToken, metadata);

    this.logger.log(
      `User ${authUser.phone ?? authUser.email} logged in [${RequestContextService.getRequestId()}]`,
    );

    // Fire-and-forget — audit failure must not break login
    this.auditLogService
      .log({ entityType: 'User', entityId: authUser.id, action: AuditAction.LOGIN, metadata: { method: 'credentials' } })
      .catch((err: unknown) => this.logger.error('Failed to write login audit log', err));

    return {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      expiresIn: this.getAccessTokenExpirationSeconds(),
      user: authUser,
    };
  }

  async register(
    input: RegisterInput,
    metadata?: { ipAddress?: string; userAgent?: string },
  ): Promise<TokenResponse> {
    const existingByEmail = await this.usersRepository.findByEmail(input.email);
    if (existingByEmail) {
      throw new ConflictException('errors.users.emailTaken');
    }

    if (input.phone) {
      const existingByPhone = await this.usersRepository.findByPhone(input.phone);
      if (existingByPhone) {
        throw new ConflictException('errors.users.phoneTaken');
      }
    }

    const role = await this.getDefaultSignupRole();

    // Country: prefer phone country code, fall back to IP geolocation
    const country =
      this.countryFromPhone(input.phone) ??
      (await this.countryFromIp(metadata?.ipAddress));

    const password = await this.hashPassword(input.password);
    await this.usersRepository.create(
      {
        name: input.name,
        phone: input.phone ?? null,
        email: input.email,
        password,
        roleId: role.id,
        address: null,
        country,
      },
      'self-register',
    );

    const created = await this.usersRepository.findByEmail(input.email);
    if (!created) {
      throw new NotFoundException('errors.auth.userNotFound');
    }

    const authUser = this.buildAuthenticatedUser(created);
    const tokens = await this.generateTokens(authUser);
    await this.createSession(authUser.id, tokens.refreshToken, metadata);

    return {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      expiresIn: this.getAccessTokenExpirationSeconds(),
      user: authUser,
    };
  }

  async googleAuth(
    accessToken: string,
    metadata?: { ipAddress?: string; userAgent?: string },
  ): Promise<TokenResponse> {
    // Verify the access token by calling Google's userinfo endpoint.
    // Google validates the token server-side — no client secret needed.
    let userInfo: Record<string, string>;

    try {
      const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!res.ok) {
        throw new BadRequestException('errors.auth.googleInvalidToken');
      }
      userInfo = (await res.json()) as Record<string, string>;
    } catch (err) {
      if (err instanceof BadRequestException) throw err;
      this.logger.error('Google userinfo request failed', err);
      throw new InternalServerErrorException('errors.http.internalServer');
    }

    const googleId = userInfo.sub;
    const email = userInfo.email;
    const name = userInfo.name || userInfo.email?.split('@')[0] || 'User';

    if (!googleId || !email) {
      throw new BadRequestException('errors.auth.googleInvalidToken');
    }

    // Try to find by Google ID first (returning user via Google)
    let user = await this.usersRepository.findByGoogleId(googleId);

    if (!user) {
      // Check if account exists with this email
      const existingByEmail = await this.usersRepository.findByEmail(email);

      if (existingByEmail) {
        // Link the Google ID to the existing account
        const existingId = this.requireUserId(existingByEmail);
        await this.usersRepository.linkGoogleId(existingId, googleId);
        user = { ...existingByEmail, googleId };
      } else {
        // New user — auto-register via Google
        const role = await this.getDefaultSignupRole();
        const randomPassword = await this.hashPassword(
          crypto.randomUUID() + crypto.randomUUID(),
        );
        const country = await this.countryFromIp(metadata?.ipAddress);

        await this.usersRepository.create(
          {
            name,
            email,
            phone: null,
            password: randomPassword,
            roleId: role.id,
            googleId,
            country,
          },
          'google-oauth',
        );

        const created = await this.usersRepository.findByEmail(email);
        if (!created) {
          throw new NotFoundException('errors.auth.userNotFound');
        }
        user = created;
      }
    }

    this.assertUserEnabled(user);

    const authUser = this.buildAuthenticatedUser(user);
    const tokens = await this.generateTokens(authUser);
    await this.createSession(authUser.id, tokens.refreshToken, metadata);

    this.logger.log(
      `User ${authUser.email} signed in via Google [${RequestContextService.getRequestId()}]`,
    );

    // Fire-and-forget — audit failure must not break login
    this.auditLogService
      .log({ entityType: 'User', entityId: authUser.id, action: AuditAction.LOGIN, metadata: { method: 'google' } })
      .catch((err: unknown) => this.logger.error('Failed to write Google login audit log', err));

    return {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      expiresIn: this.getAccessTokenExpirationSeconds(),
      user: authUser,
    };
  }

  async forgotPassword(email: string): Promise<void> {
    // Always return successfully — never reveal whether the email exists
    const user = await this.usersRepository.findByEmail(email);
    if (!user || user.isDeleted || !user.isActive) return;

    const token = crypto.randomBytes(32).toString('hex');
    const key = `${this.RESET_KEY_PREFIX}${token}`;
    const userId = this.requireUserId(user);

    await this.redis.set(key, userId, 'EX', this.RESET_TOKEN_TTL);

    const appUrl = this.configService.get<string>('appUrl') ?? 'https://mizanalhofaz.com';
    const resetLink = `${appUrl}/en/reset-password?token=${token}`;

    try {
      await this.mailService.sendPasswordReset(user.email, user.name, resetLink);
    } catch {
      // Don't surface mail errors to the caller — log is enough
      this.logger.error(`Failed to send password reset email to ${user.email}`);
    }
  }

  async resetPassword(token: string, newPassword: string): Promise<void> {
    const key = `${this.RESET_KEY_PREFIX}${token}`;
    const userId = await this.redis.get(key);

    if (!userId) {
      throw new BadRequestException('errors.auth.resetTokenInvalid');
    }

    const user = await this.usersRepository.findById(userId);
    if (!user || user.isDeleted || !user.isActive) {
      throw new BadRequestException('errors.auth.resetTokenInvalid');
    }

    const hashed = await this.hashPassword(newPassword);
    await this.usersRepository.updatePassword(userId, hashed);

    // Invalidate the token immediately (one-time use)
    await this.redis.del(key);

    // Revoke all active sessions so old tokens can't be reused
    await this.sessionModel.updateMany({ userId, isRevoked: false }, { isRevoked: true });

    this.logger.log(`Password reset for user ${user.email}`);
  }

  async refresh(
    refreshToken: string,
    metadata?: { ipAddress?: string; userAgent?: string },
  ): Promise<TokenResponse> {
    const payload = await this.verifyRefreshToken(refreshToken);
    if (!payload) {
      throw new UnauthorizedException({
        errorCode: ErrorCode.REFRESH_TOKEN_INVALID,
        message: 'errors.auth.invalidRefreshToken',
      });
    }

    const tokenHash = this.hashToken(refreshToken);
    const session = await this.sessionModel.findOne({
      tokenHash,
      isRevoked: false,
    });

    if (!session) {
      this.logger.warn(
        `Refresh token reuse detected for user ${payload.sub} [${RequestContextService.getRequestId()}]`,
      );
      await this.sessionModel.updateMany(
        { userId: payload.sub },
        { isRevoked: true },
      );
      throw new UnauthorizedException({
        errorCode: ErrorCode.REFRESH_TOKEN_INVALID,
        message: 'errors.auth.refreshTokenRevoked',
      });
    }

    const freshUser = await this.usersRepository.findById(payload.sub);
    if (!freshUser || !freshUser.isActive) {
      throw new UnauthorizedException({
        errorCode: ErrorCode.UNAUTHORIZED,
        message: 'errors.auth.accountDisabled',
      });
    }

    const authUser = this.buildAuthenticatedUser(freshUser);
    const tokens = await this.generateTokens(authUser);

    session.isRevoked = true;
    await session.save();

    await this.createSession(authUser.id, tokens.refreshToken, {
      ipAddress: metadata?.ipAddress || session.ipAddress || undefined,
      userAgent: metadata?.userAgent || session.userAgent || undefined,
    });

    return {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      expiresIn: this.getAccessTokenExpirationSeconds(),
      user: authUser,
    };
  }

  async logout(refreshToken: string): Promise<void> {
    const tokenHash = this.hashToken(refreshToken);
    await this.sessionModel.updateOne(
      { tokenHash },
      { isRevoked: true },
    );
  }

  async logoutAll(userId: string): Promise<void> {
    await this.sessionModel.updateMany(
      { userId, isRevoked: false },
      { isRevoked: true },
    );

    this.logger.log(
      `All sessions revoked for user ${userId} [${RequestContextService.getRequestId()}]`,
    );
  }

  async validateUser(
    identifier: string,
    password: string,
  ): Promise<AuthenticatedUser | null> {
    const user = await this.usersRepository.findByIdentifier(identifier);
    if (!user || user.isDeleted || !user.isActive) {
      return null;
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return null;
    }

    return this.buildAuthenticatedUser(user);
  }

  async getMe(userId: string): Promise<IUser> {
    const user = await this.usersRepository.findById(userId);
    if (!user) {
      throw new NotFoundException('errors.auth.userNotFound');
    }

    return user;
  }

  async generateTokens(
    user: AuthenticatedUser,
  ): Promise<{ accessToken: string; refreshToken: string }> {
    const payload: Omit<JwtPayload, 'iat' | 'exp' | 'iss' | 'aud'> = {
      sub: user.id,
      phone: user.phone,
      name: user.name,
      role: user.role,
    };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload, {
        secret: this.configService.get<string>('jwt.secret'),
        expiresIn: this.getAccessTokenExpirationSeconds(),
        issuer: this.configService.get<string>('jwt.issuer'),
        audience: this.configService.get<string>('jwt.audience'),
      }),
      this.jwtService.signAsync(payload, {
        secret: this.configService.get<string>('jwt.refreshSecret'),
        expiresIn: this.parseTimeToSeconds(
          this.configService.get<string>('jwt.refreshExpiresIn') || '7d',
        ),
        issuer: this.configService.get<string>('jwt.issuer'),
        audience: this.configService.get<string>('jwt.audience'),
      }),
    ]);

    return { accessToken, refreshToken };
  }

  async verifyRefreshToken(token: string): Promise<JwtPayload | null> {
    try {
      return await this.jwtService.verifyAsync<JwtPayload>(token, {
        secret: this.configService.get<string>('jwt.refreshSecret'),
        issuer: this.configService.get<string>('jwt.issuer'),
        audience: this.configService.get<string>('jwt.audience'),
      });
    } catch {
      return null;
    }
  }

  async hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, this.BCRYPT_SALT_ROUNDS);
  }

  protected buildAuthenticatedUser(
    user: IUser | IUserWithPassword,
  ): AuthenticatedUser {
    return {
      id: this.requireUserId(user),
      name: user.name,
      phone: user.phone,
      email: user.email,
      role: user.role,
    };
  }

  private async getDefaultSignupRole(): Promise<IRole> {
    const role = await this.rolesRepository.findBySlug(SYSTEM_ROLE_SLUGS.END_USER);
    if (role) {
      return role;
    }

    this.logger.error(
      `Default signup role "${SYSTEM_ROLE_SLUGS.END_USER}" is not configured`,
    );

    throw new InternalServerErrorException({
      errorCode: ErrorCode.INTERNAL_ERROR,
      message: 'errors.http.internalServer',
    });
  }

  private assertUserEnabled(user: IUser | IUserWithPassword): void {
    if (user.isDeleted || !user.isActive) {
      throw new UnauthorizedException({
        errorCode: ErrorCode.UNAUTHORIZED,
        message: 'errors.auth.accountDisabled',
      });
    }
  }

  private requireUserId(user: IUser | IUserWithPassword): string {
    if (user.id) {
      return user.id;
    }

    throw new NotFoundException('errors.auth.userNotFound');
  }

  private async createSession(
    userId: string,
    refreshToken: string,
    metadata?: { ipAddress?: string; userAgent?: string },
  ): Promise<void> {
    await this.sessionModel.create({
      userId,
      tokenHash: this.hashToken(refreshToken),
      expiresAt: new Date(Date.now() + this.getRefreshTokenExpirationMs()),
      ipAddress: metadata?.ipAddress || undefined,
      userAgent: metadata?.userAgent || undefined,
      lastActiveAt: new Date(),
    });
  }

  private hashToken(token: string): string {
    return crypto.createHash('sha256').update(token).digest('hex');
  }

  private getAccessTokenExpirationSeconds(): number {
    const expiresIn = this.configService.get<string>('jwt.expiresIn') || '15m';
    return this.parseTimeToSeconds(expiresIn);
  }

  private getRefreshTokenExpirationMs(): number {
    const expiresIn = this.configService.get<string>('jwt.refreshExpiresIn') || '7d';
    return this.parseTimeToSeconds(expiresIn) * 1000;
  }

  /**
   * Extract ISO 3166-1 alpha-2 country code from an E.164 phone number.
   * Returns null if the phone is absent or unparseable.
   */
  private countryFromPhone(phone?: string | null): string | null {
    if (!phone) return null;
    try {
      const parsed = parsePhoneNumber(phone);
      return parsed?.country ?? null;
    } catch {
      return null;
    }
  }

  /**
   * Resolve country code from an IP address using ip-api.com (free tier).
   * Fire-and-forget style: returns null on any error or timeout.
   * Used only when phone is absent (e.g. Google OAuth registrations).
   */
  private async countryFromIp(ip?: string): Promise<string | null> {
    if (!ip || ip === '::1' || ip === '127.0.0.1') return null;
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 2000);
      const res = await fetch(`http://ip-api.com/json/${ip}?fields=countryCode`, {
        signal: controller.signal,
      });
      clearTimeout(timeout);
      if (!res.ok) return null;
      const data = (await res.json()) as { countryCode?: string };
      return data.countryCode ?? null;
    } catch {
      return null;
    }
  }

  private parseTimeToSeconds(timeString: string): number {
    const match = timeString.match(/^(\d+)([smhd])$/);
    if (!match) return 900;

    const value = parseInt(match[1], 10);
    const unit = match[2];

    const multipliers: Record<string, number> = {
      s: 1,
      m: 60,
      h: 3600,
      d: 86400,
    };

    return value * (multipliers[unit] || 60);
  }
}
