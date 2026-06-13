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
  BaseResponse,
} from "@workspace/types";
import { apiClient, type AuthRequestConfig } from "../lib/axios";

/**
 * Auth service for login, refresh, logout, and profile endpoints.
 */
export const authService = {
  login: async (payload: LoginRequest): Promise<AuthPayload> => {
    const response = await apiClient.post<BaseResponse<AuthPayload>>(
      "/auth/login",
      payload
    );
    return response.data.data;
  },
  googleAuth: async (payload: GoogleAuthRequest): Promise<AuthPayload> => {
    const response = await apiClient.post<BaseResponse<AuthPayload>>(
      "/auth/google",
      payload,
      { skipAuthRefresh: true } as AuthRequestConfig
    );
    return response.data.data;
  },
  register: async (payload: RegisterRequest): Promise<AuthPayload> => {
    const response = await apiClient.post<BaseResponse<AuthPayload>>(
      "/auth/register",
      payload,
      { skipAuthRefresh: true } as AuthRequestConfig
    );
    return response.data.data;
  },
  refresh: async (payload: RefreshRequest): Promise<AuthTokens> => {
    const response = await apiClient.post<BaseResponse<AuthPayload>>(
      "/auth/refresh",
      payload,
      { skipAuthRefresh: true } as AuthRequestConfig
    );
    const data = response.data.data;
    return {
      accessToken: data.accessToken,
      refreshToken: data.refreshToken,
      expiresIn: data.expiresIn,
    };
  },
  logout: async (payload: LogoutRequest): Promise<void> => {
    await apiClient.post(
      "/auth/logout",
      payload,
      { skipAuthRefresh: true } as AuthRequestConfig
    );
  },
  forgotPassword: async (payload: ForgotPasswordRequest): Promise<void> => {
    await apiClient.post("/auth/forgot-password", payload, {
      skipAuthRefresh: true,
    } as AuthRequestConfig);
  },
  resetPassword: async (payload: ResetPasswordRequest): Promise<void> => {
    await apiClient.post("/auth/reset-password", payload, {
      skipAuthRefresh: true,
    } as AuthRequestConfig);
  },
  me: async (): Promise<AuthenticatedUser> => {
    const response = await apiClient.get<BaseResponse<AuthenticatedUser>>(
      "/auth/me"
    );
    return response.data.data;
  },
};
