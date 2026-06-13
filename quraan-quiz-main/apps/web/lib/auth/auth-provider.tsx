"use client";

/**
 * Auth provider wired to the API client and cookie storage.
 * Replace demo login flow with your real user auth when ready.
 */
import * as React from "react";
import type {
  AuthPayload,
  AuthTokens,
  AuthenticatedUser,
  GoogleAuthRequest,
  LoginRequest,
  RegisterRequest,
} from "@workspace/types";
import { configureAuthHandlers } from "@workspace/api-client";
import { AuthContext, type AuthStatus } from "./auth-context";
import { getApiLanguage } from "@/lib/api-language";
import {
  clearTokens,
  getAccessToken,
  getRefreshToken,
  setTokens,
} from "./token-storage";
import {
  getProfile,
  googleAuth as googleAuthRequest,
  login as loginRequest,
  logout as logoutRequest,
  register as registerRequest,
  refresh as refreshRequest,
} from "./auth-service";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = React.useState<AuthStatus>("idle");
  const [user, setUser] = React.useState<AuthenticatedUser | null>(null);

  React.useEffect(() => {
    configureAuthHandlers({
      getAccessToken,
      getRefreshToken,
      getLanguage: getApiLanguage,
      onTokensUpdated: (tokens: AuthTokens) => setTokens(tokens),
      onAuthFailure: () => {
        clearTokens();
        setUser(null);
        setStatus("unauthenticated");
      },
    });
  }, []);

  React.useEffect(() => {
    const accessToken = getAccessToken();
    if (!accessToken) {
      setStatus("unauthenticated");
      return;
    }

    setStatus("loading");

    const loadProfile = async () => {
      try {
        const profile = await getProfile();
        setUser(profile);
        setStatus("authenticated");
      } catch {
        clearTokens();
        setUser(null);
        setStatus("unauthenticated");
      }
    };

    void loadProfile();
  }, []);

  const login = async (
    payload: LoginRequest
  ): Promise<AuthenticatedUser | null> => {
    setStatus("loading");
    try {
      const response = await loginRequest(payload);
      setTokens({
        accessToken: response.accessToken,
        refreshToken: response.refreshToken,
        expiresIn: response.expiresIn,
      });
      setUser(response.user);
      setStatus("authenticated");
      return response.user;
    } catch {
      setStatus("unauthenticated");
      return null;
    }
  };

  const register = async (
    payload: RegisterRequest
  ): Promise<AuthenticatedUser | null> => {
    setStatus("loading");
    try {
      const response = await registerRequest(payload);
      setTokens({
        accessToken: response.accessToken,
        refreshToken: response.refreshToken,
        expiresIn: response.expiresIn,
      });
      setUser(response.user);
      setStatus("authenticated");
      return response.user;
    } catch (error) {
      setStatus("unauthenticated");
      // Rethrow so callers can inspect the failure (e.g. 409 conflict when the
      // email/phone is already registered) and surface a specific message.
      throw error;
    }
  };

  const googleAuth = async (
    payload: GoogleAuthRequest
  ): Promise<AuthenticatedUser | null> => {
    setStatus("loading");
    try {
      const response = await googleAuthRequest(payload);
      setTokens({
        accessToken: response.accessToken,
        refreshToken: response.refreshToken,
        expiresIn: response.expiresIn,
      });
      setUser(response.user);
      setStatus("authenticated");
      return response.user;
    } catch {
      setStatus("unauthenticated");
      return null;
    }
  };

  const logout = async () => {
    const refreshToken = getRefreshToken();
    try {
      if (refreshToken) {
        await logoutRequest({ refreshToken });
      }
    } finally {
      clearTokens();
      setUser(null);
      setStatus("unauthenticated");
    }
  };

  const refresh = async () => {
    const refreshToken = getRefreshToken();
    if (!refreshToken) {
      setStatus("unauthenticated");
      return;
    }

    try {
      const tokens = await refreshRequest({ refreshToken });
      setTokens(tokens);
    } catch {
      clearTokens();
      setUser(null);
      setStatus("unauthenticated");
    }
  };

  const applySession = (payload: AuthPayload) => {
    setTokens({
      accessToken: payload.accessToken,
      refreshToken: payload.refreshToken,
      expiresIn: payload.expiresIn,
    });
    setUser(payload.user);
    setStatus("authenticated");
  };

  const value = { status, user, login, register, googleAuth, logout, refresh, applySession };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
