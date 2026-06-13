"use client";

/**
 * Auth context exposing login/logout helpers and session state.
 */
import * as React from "react";
import type {
  AuthPayload,
  AuthenticatedUser,
  GoogleAuthRequest,
  LoginRequest,
  RegisterRequest,
} from "@workspace/types";

export type AuthStatus =
  | "idle"
  | "loading"
  | "authenticated"
  | "unauthenticated";

export type AuthContextValue = {
  status: AuthStatus;
  user: AuthenticatedUser | null;
  login: (payload: LoginRequest) => Promise<AuthenticatedUser | null>;
  register: (payload: RegisterRequest) => Promise<AuthenticatedUser | null>;
  googleAuth: (payload: GoogleAuthRequest) => Promise<AuthenticatedUser | null>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
  /**
   * Apply a server-issued auth payload (from the quiz submit flow) without
   * making another HTTP call. Use sparingly — it bypasses the standard
   * login/register hooks.
   */
  applySession: (payload: AuthPayload) => void;
};

export const AuthContext = React.createContext<AuthContextValue | undefined>(
  undefined
);

export const useAuth = (): AuthContextValue => {
  const context = React.useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
};
