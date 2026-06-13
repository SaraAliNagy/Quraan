import type { AuthenticatedUser } from "./user";

/**
 * Auth request/response types shared between apps.
 */
export type LoginRequest = {
  identifier: string;
  password: string;
};

export type GoogleAuthRequest = {
  accessToken: string;
};

export type ForgotPasswordRequest = {
  email: string;
};

export type ResetPasswordRequest = {
  token: string;
  password: string;
};

export type RegisterRequest = {
  name: string;
  phone?: string;
  email: string;
  password: string;
};

export type RefreshRequest = {
  refreshToken: string;
};

export type LogoutRequest = {
  refreshToken: string;
};

export type AuthTokens = {
  accessToken: string;
  refreshToken: string;
  expiresIn?: number;
};

export type AuthPayload = AuthTokens & {
  user: AuthenticatedUser;
};
