"use client";

/**
 * Browser cookie helpers for auth tokens used by middleware.
 * Adjust cookie names or lifetimes here when rebranding the template.
 */
import Cookies from "js-cookie";
import type { AuthTokens } from "@workspace/types";

const ACCESS_TOKEN_KEY = "access_token";
const REFRESH_TOKEN_KEY = "refresh_token";
const DEFAULT_ACCESS_MAX_AGE = 15 * 60; // seconds
const DEFAULT_REFRESH_MAX_AGE = 7 * 24 * 60 * 60; // seconds

const secondsToDays = (seconds: number) => Math.max(1, seconds / 86400);

const isBrowser = () => typeof window !== "undefined";

export const getAccessToken = (): string | null => {
  if (!isBrowser()) return null;
  return Cookies.get(ACCESS_TOKEN_KEY) ?? null;
};

export const getRefreshToken = (): string | null => {
  if (!isBrowser()) return null;
  return Cookies.get(REFRESH_TOKEN_KEY) ?? null;
};

export const setTokens = (tokens: AuthTokens) => {
  if (!isBrowser()) return;

  const accessMaxAge = tokens.expiresIn ?? DEFAULT_ACCESS_MAX_AGE;
  const refreshMaxAge = DEFAULT_REFRESH_MAX_AGE;
  const secure = window.location.protocol === "https:";

  Cookies.set(ACCESS_TOKEN_KEY, tokens.accessToken, {
    expires: secondsToDays(accessMaxAge),
    sameSite: "lax",
    secure,
  });
  Cookies.set(REFRESH_TOKEN_KEY, tokens.refreshToken, {
    expires: secondsToDays(refreshMaxAge),
    sameSite: "lax",
    secure,
  });
};

export const clearTokens = () => {
  if (!isBrowser()) return;
  Cookies.remove(ACCESS_TOKEN_KEY);
  Cookies.remove(REFRESH_TOKEN_KEY);
};
