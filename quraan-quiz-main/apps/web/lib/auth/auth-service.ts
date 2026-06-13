/**
 * Thin wrapper around the shared API client auth service.
 * Keeps UI logic decoupled from transport details.
 */
import type {
  AuthPayload,
  AuthTokens,
  ForgotPasswordRequest,
  GoogleAuthRequest,
  LoginRequest,
  LogoutRequest,
  RegisterRequest,
  RefreshRequest,
  ResetPasswordRequest,
  AuthenticatedUser,
} from "@workspace/types";
import { authService } from "@workspace/api-client";

export const forgotPassword = async (
  payload: ForgotPasswordRequest
): Promise<void> => {
  await authService.forgotPassword(payload);
};

export const resetPassword = async (
  payload: ResetPasswordRequest
): Promise<void> => {
  await authService.resetPassword(payload);
};

export const googleAuth = async (
  payload: GoogleAuthRequest
): Promise<AuthPayload> => {
  return authService.googleAuth(payload);
};

export const login = async (payload: LoginRequest): Promise<AuthPayload> => {
  return authService.login(payload);
};

export const register = async (
  payload: RegisterRequest
): Promise<AuthPayload> => {
  return authService.register(payload);
};

export const refresh = async (payload: RefreshRequest): Promise<AuthTokens> => {
  return authService.refresh(payload);
};

export const logout = async (payload: LogoutRequest): Promise<void> => {
  await authService.logout(payload);
};

export const getProfile = async (): Promise<AuthenticatedUser> => {
  return authService.me();
};
