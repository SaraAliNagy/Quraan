import axios, {
  type AxiosError,
  type AxiosInstance,
  type AxiosRequestConfig,
  type AxiosRequestHeaders,
} from "axios";
import type { AuthTokens } from "@workspace/types";

/**
 * Optional auth handlers wired by the consuming app.
 */
export type AuthHandlers = {
  getAccessToken: () => string | null;
  getRefreshToken: () => string | null;
  getLanguage?: () => string | null;
  onTokensUpdated?: (tokens: AuthTokens) => void;
  onAuthFailure?: () => void;
};

export type AuthRequestConfig = AxiosRequestConfig & {
  _retry?: boolean;
  skipAuthRefresh?: boolean;
};

let authHandlers: AuthHandlers = {
  getAccessToken: () => null,
  getRefreshToken: () => null,
  getLanguage: () => null,
};

export const configureAuthHandlers = (handlers: Partial<AuthHandlers>) => {
  authHandlers = { ...authHandlers, ...handlers };
};

const resolveBaseUrl = () =>
  process.env.NEXT_PUBLIC_API_URL ||
  process.env.API_URL ||
  "http://localhost:3000/api/v1";

export const apiClient: AxiosInstance = axios.create({
  baseURL: resolveBaseUrl(),
  // Required for the anonymous quiz cookie (qz_attempt) — the browser must
  // send and accept the signed cookie set by /quiz-attempts.
  withCredentials: true,
});

const refreshClient = axios.create({
  baseURL: apiClient.defaults.baseURL,
  withCredentials: true,
});

export const setApiBaseUrl = (baseURL: string) => {
  apiClient.defaults.baseURL = baseURL;
  refreshClient.defaults.baseURL = baseURL;
};

type RefreshResponse = {
  success?: boolean;
  data?: AuthTokens;
};

const resolveLanguage = (): "en" | "ar" | null => {
  const rawLanguage = authHandlers.getLanguage?.();
  const language = rawLanguage?.toLowerCase().trim();
  if (language === "en" || language === "ar") {
    return language;
  }
  return null;
};

const requestRefresh = async (refreshToken: string): Promise<AuthTokens | null> => {
  const language = resolveLanguage();
  const response = await refreshClient.post<RefreshResponse>("/auth/refresh", {
    refreshToken,
  }, {
    headers: language ? { "X-Language": language } : undefined,
  });

  return response.data?.data ?? null;
};

let refreshPromise: Promise<AuthTokens | null> | null = null;

apiClient.interceptors.request.use((config) => {
  const language = resolveLanguage();
  const token = authHandlers.getAccessToken();
  if (token || language) {
    config.headers = {
      ...(config.headers ?? {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(language ? { "X-Language": language } : {}),
    } as AxiosRequestHeaders;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const status = error.response?.status;
    const original = error.config as AuthRequestConfig | undefined;

    if (!original || status !== 401 || original._retry || original.skipAuthRefresh) {
      return Promise.reject(error);
    }

    const refreshToken = authHandlers.getRefreshToken();
    if (!refreshToken) {
      authHandlers.onAuthFailure?.();
      return Promise.reject(error);
    }

    original._retry = true;

    try {
      refreshPromise = refreshPromise ?? requestRefresh(refreshToken);
      const tokens = await refreshPromise;
      refreshPromise = null;

      if (!tokens?.accessToken) {
        authHandlers.onAuthFailure?.();
        return Promise.reject(error);
      }

      authHandlers.onTokensUpdated?.(tokens);
      original.headers = {
        ...(original.headers ?? {}),
        Authorization: `Bearer ${tokens.accessToken}`,
      } as AxiosRequestHeaders;

      return apiClient.request(original);
    } catch (refreshError) {
      refreshPromise = null;
      authHandlers.onAuthFailure?.();
      return Promise.reject(refreshError);
    }
  }
);
