import { IUser, IUserRole } from '@/modules/users/interfaces/user.interface';
import { JwtPayload } from './jwt-payload.interface';

export interface AuthenticatedUser {
  id: string;
  name: string;
  phone: string | null;
  email: string;
  role: IUserRole;
}

export interface RegisterInput {
  name: string;
  phone?: string | null;
  email: string;
  password: string;
}

export interface TokenResponse {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  user: AuthenticatedUser;
}

export interface IAuthService {
  login(
    identifier: string,
    password: string,
    metadata?: { ipAddress?: string; userAgent?: string },
  ): Promise<TokenResponse>;
  register(
    input: RegisterInput,
    metadata?: { ipAddress?: string; userAgent?: string },
  ): Promise<TokenResponse>;
  refresh(
    refreshToken: string,
    metadata?: { ipAddress?: string; userAgent?: string },
  ): Promise<TokenResponse>;
  logout(refreshToken: string): Promise<void>;
  logoutAll(userId: string): Promise<void>;
  validateUser(identifier: string, password: string): Promise<AuthenticatedUser | null>;
  getMe(userId: string): Promise<IUser>;
  generateTokens(user: AuthenticatedUser): Promise<{
    accessToken: string;
    refreshToken: string;
  }>;
  verifyRefreshToken(token: string): Promise<JwtPayload | null>;
}
