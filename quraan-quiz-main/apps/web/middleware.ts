/**
 * Middleware for locale routing and auth session refresh.
 * Update supported locales and auth cookie keys to match your project.
 */
import { match } from "@formatjs/intl-localematcher";
import Negotiator from "negotiator";
import { NextRequest, NextResponse } from "next/server";
import {
  DASHBOARD_ACCESS_CAPABILITY,
  hasCapabilityValue,
} from "./lib/auth/capabilities";

/**
 * Defines the supported locales for the application.
 * @type {string[]}
 */
export const supportedLocales: string[] = ["en", "ar"];

/**
 * Defines the default locale for the application.
 * @type {string}
 */
export const defaultLocale: string = "en";

// Middleware runs server-side, so prefer an internal/server-reachable API URL
// when provided (e.g. the container service name in Docker). Falls back to the
// public browser URL, which is correct in production where it is reachable.
const API_BASE_URL =
  process.env.API_INTERNAL_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:3000/api/v1";
const ACCESS_TOKEN_DEFAULT_MAX_AGE = 15 * 60;
const REFRESH_TOKEN_DEFAULT_MAX_AGE = 7 * 24 * 60 * 60;
const AUTH_SYNC_KEYS = {
  access: "access_token",
  refresh: "refresh_token",
};
const DEFAULT_API_LANGUAGE = "en";

type AuthRefreshPayload = {
  accessToken: string;
  refreshToken: string;
  expiresIn?: number;
};

type ApiResponse<T> = {
  success?: boolean;
  data?: T;
};

const decodeJwtPayload = (token: string): Record<string, unknown> | null => {
  const parts = token.split(".");
  if (parts.length < 2) return null;
  try {
    const segment = parts[1];
    if (!segment) return null;
    const base64 = segment.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
    const json = atob(padded);
    const payload = JSON.parse(json);
    return payload && typeof payload === "object" ? payload : null;
  } catch (error) {
    return null;
  }
};

const getJwtExpiresInSeconds = (token: string): number | null => {
  const payload = decodeJwtPayload(token);
  const exp = payload?.exp;
  if (typeof exp !== "number") return null;
  const seconds = Math.floor(exp - Date.now() / 1000);
  return seconds > 0 ? seconds : 0;
};

const getJwtRoleCapabilities = (token: string): string[] => {
  const payload = decodeJwtPayload(token);
  const role = payload?.role;

  if (!role || typeof role !== "object") {
    return [];
  }

  const capabilities = (role as { capabilities?: unknown }).capabilities;
  if (!Array.isArray(capabilities)) {
    return [];
  }

  return capabilities.filter(
    (capability): capability is string => typeof capability === "string"
  );
};

const canAccessDashboardFromToken = (token: string): boolean => {
  return hasCapabilityValue(
    getJwtRoleCapabilities(token),
    DASHBOARD_ACCESS_CAPABILITY
  );
};

const applyAuthCookies = (
  response: NextResponse,
  auth: AuthRefreshPayload,
  secure: boolean
) => {
  const accessMaxAge = Math.max(
    0,
    Math.floor(auth.expiresIn ?? ACCESS_TOKEN_DEFAULT_MAX_AGE)
  );
  const refreshMaxAge =
    getJwtExpiresInSeconds(auth.refreshToken) ??
    REFRESH_TOKEN_DEFAULT_MAX_AGE;

  response.cookies.set(AUTH_SYNC_KEYS.access, auth.accessToken, {
    path: "/",
    maxAge: accessMaxAge,
    sameSite: "lax",
    secure,
  });
  response.cookies.set(AUTH_SYNC_KEYS.refresh, auth.refreshToken, {
    path: "/",
    maxAge: refreshMaxAge,
    sameSite: "lax",
    secure,
  });

};

const clearAuthCookies = (response: NextResponse) => {
  response.cookies.set(AUTH_SYNC_KEYS.access, "", { path: "/", maxAge: 0 });
  response.cookies.set(AUTH_SYNC_KEYS.refresh, "", { path: "/", maxAge: 0 });
};

const refreshSession = async (
  refreshToken: string,
  language: string
): Promise<AuthRefreshPayload | null> => {
  try {
    const refreshUrl = `${API_BASE_URL.replace(/\/$/, "")}/auth/refresh`;
    const apiLanguage = language === "ar" ? "ar" : DEFAULT_API_LANGUAGE;
    const res = await fetch(refreshUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Language": apiLanguage,
      },
      body: JSON.stringify({ refreshToken }),
      cache: "no-store",
    });

    if (!res.ok) {
      return null;
    }

    const payload = (await res.json()) as ApiResponse<AuthRefreshPayload>;
    if (
      !payload?.success ||
      !payload.data?.accessToken ||
      !payload.data?.refreshToken
    ) {
      return null;
    }

    return payload.data;
  } catch (error) {
    return null;
  }
};

/**
 * Extracts the locale from the pathname if present.
 * For example, "/en/about" returns "en".
 * @param {string} pathname - The URL pathname.
 * @returns {string | undefined} The detected locale or undefined.
 */
function getPathLocale(pathname: string): string | undefined {
  const segments = pathname.split("/").filter(Boolean); // Remove empty segments
  if (segments.length > 0 && supportedLocales.includes(segments[0] as string)) {
    return segments[0];
  }
  return undefined;
}

/**
 * Retrieves the preferred locale.
 * 1. Prioritizes a locale from the URL if present.
 * 2. Falls back to locale set in the `NEXT_LOCALE` cookie.
 * 3. Falls back to the `Accept-Language` header if no cookie is set or it's invalid.
 * 4. Defaults to `defaultLocale` if no preference can be determined.
 * @param {NextRequest} request - The Next.js request object.
 * @param {string} [urlLocale] - The locale extracted from the URL path, if present.
 * @returns {{ locale: string; source: "url" | "cookie" | "header" | "default" }} The preferred locale and its source.
 */
function getLocale(
  request: NextRequest,
  urlLocale?: string
): {
  locale: string;
  source: "url" | "cookie" | "header" | "default";
} {
  // 1. Use URL locale if present
  if (urlLocale && supportedLocales.includes(urlLocale)) {
    return { locale: urlLocale, source: "url" };
  }

  // 2. Try to get locale from cookie
  const cookieLocale = request.cookies.get("NEXT_LOCALE")?.value;
  if (cookieLocale && supportedLocales.includes(cookieLocale)) {
    return { locale: cookieLocale, source: "cookie" };
  }

  // 2. Fallback to Accept-Language header
  const negotiatorHeaders: Record<string, string> = {};
  request.headers.forEach((value, key) => (negotiatorHeaders[key] = value));

  // Create a mutable copy for Negotiator, as it might modify the array.
  const mutableLocales = [...supportedLocales];
  const languages = new Negotiator({ headers: negotiatorHeaders }).languages(
    mutableLocales
  );

  try {
    const matchedLocale = match(languages, mutableLocales, defaultLocale);
    if (matchedLocale && matchedLocale !== defaultLocale) {
      return { locale: matchedLocale, source: "header" };
    }
  } catch (e) {
    // Ignore error if match fails, will fallback to defaultLocale
    console.warn("Locale matching from headers failed:", e);
  }

  // 3. Fallback to default locale
  return { locale: defaultLocale, source: "default" };
}

/**
 * Middleware function to handle internationalization (i18n).
 * It detects the user's preferred locale and redirects to the appropriate URL
 * if the current URL does not match the preferred locale.
 * It also sets the `NEXT_LOCALE` cookie if the locale was determined from headers.
 * Skips API routes, Next.js internal paths, and common static file types.
 *
 * @param {NextRequest} request - The Next.js request object.
 * @returns {NextResponse | undefined} A NextResponse object for redirection, or undefined if no redirection is needed.
 */
export function i18nMiddleware(request: NextRequest): NextResponse | undefined {
  const { pathname, search, hash } = request.nextUrl;

  // Skip API routes, Next.js internal paths, and common static file extensions.
  if (
    pathname.startsWith("/api/") ||
    pathname.startsWith("/_next/") ||
    pathname.match(
      /\.(ico|jpg|jpeg|png|gif|svg|webp|css|js|txt|xml|json|woff|woff2|ttf|eot|mp3|wav|ogg)$/i
    )
  ) {
    return undefined; // Do not process these paths for localization
  }

  const currentPathLocale = getPathLocale(pathname);

  const { locale: preferredLocale, source: localeSource } = getLocale(
    request,
    currentPathLocale
  );

  // If the path already has the correct locale, do nothing.
  if (currentPathLocale === preferredLocale) {
    return undefined;
  }

  // Construct the new pathname.
  // If currentPathLocale exists, we remove it before prepending the preferredLocale.
  let newPathname = pathname;
  if (currentPathLocale) {
    newPathname = newPathname.substring(`/${currentPathLocale}`.length);
    if (newPathname === "") newPathname = "/"; // Handle case like /en -> /
  }
  // Ensure leading slash for non-empty paths, handle root path correctly
  newPathname = `/${preferredLocale}${newPathname === "/" ? "" : newPathname}`;

  // Clone the URL to modify it safely
  const newUrl = request.nextUrl.clone();
  newUrl.pathname = newPathname;
  newUrl.search = search; // Preserve query parameters
  newUrl.hash = hash; // Preserve hash

  const response = NextResponse.redirect(newUrl);

  // Set the cookie only if locale was determined from headers or default,
  // and it's not already set to this preferredLocale.
  // Note: We don't update cookie for URL-based locales to maintain URL priority
  if (
    localeSource !== "url" &&
    (localeSource === "header" || localeSource === "default") &&
    request.cookies.get("NEXT_LOCALE")?.value !== preferredLocale
  ) {
    response.cookies.set("NEXT_LOCALE", preferredLocale, {
      path: "/",
      sameSite: "lax", // Or 'strict' or 'none' depending on requirements
      maxAge: 365 * 24 * 60 * 60, // 1 year
    });
  }

  return response;
}

/**
 * Combined middleware: i18n routing + auth guard for dashboard routes.
 */
export default async function middleware(
  request: NextRequest
): Promise<NextResponse | undefined> {
  // First apply i18n logic (may redirect)
  const i18nResult = i18nMiddleware(request);
  if (i18nResult) return i18nResult;

  const { pathname } = request.nextUrl;
  const langFromPath = getPathLocale(pathname);
  const lang = langFromPath || defaultLocale;
  const accessToken = request.cookies.get(AUTH_SYNC_KEYS.access)?.value;
  const refreshToken = request.cookies.get(AUTH_SYNC_KEYS.refresh)?.value;
  const forwardedProto = request.headers.get("x-forwarded-proto");
  const secure =
    forwardedProto === "https" || request.nextUrl.protocol === "https:";

  const isDashboard = pathname.startsWith(`/${lang}/dashboard`);
  const isLogin =
    pathname === `/${lang}/login` || pathname.startsWith(`/${lang}/login/`);
  const isSignup =
    pathname === `/${lang}/signup` || pathname.startsWith(`/${lang}/signup/`);
  const homeUrl = new URL(`/${lang}`, request.url);
  const dashboardUrl = new URL(`/${lang}/dashboard`, request.url);

  if ((isLogin || isSignup) && accessToken) {
    return NextResponse.redirect(
      canAccessDashboardFromToken(accessToken) ? dashboardUrl : homeUrl
    );
  }

  if (!accessToken && refreshToken && (isDashboard || isLogin || isSignup)) {
    const refreshed = await refreshSession(refreshToken, lang);
    if (refreshed) {
      const hasDashboardAccess = canAccessDashboardFromToken(
        refreshed.accessToken
      );
      const redirectUrl =
        isLogin || isSignup
          ? hasDashboardAccess
            ? dashboardUrl
            : homeUrl
          : isDashboard && !hasDashboardAccess
            ? homeUrl
            : request.nextUrl.clone();
      const response = NextResponse.redirect(redirectUrl);
      applyAuthCookies(response, refreshed, secure);
      return response;
    }

    if (isDashboard) {
      const loginUrl = new URL(`/${lang}/login`, request.url);
      const response = NextResponse.redirect(loginUrl);
      clearAuthCookies(response);
      return response;
    }

    const response = NextResponse.next();
    clearAuthCookies(response);
    return response;
  }

  if (isDashboard && !accessToken) {
    const loginUrl = new URL(`/${lang}/login`, request.url);
    return NextResponse.redirect(loginUrl);
  }

  if (isDashboard && accessToken && !canAccessDashboardFromToken(accessToken)) {
    // The access token may be stale — e.g. the user was just promoted to a role
    // that grants dashboard access (Group Owner), but their cookie still holds
    // the pre-promotion token. Refresh once and re-evaluate before giving up so
    // newly-granted dashboard sections (like Groups) work without a re-login.
    if (refreshToken) {
      const refreshed = await refreshSession(refreshToken, lang);
      if (refreshed) {
        const allowed = canAccessDashboardFromToken(refreshed.accessToken);
        const response = allowed
          ? NextResponse.next()
          : NextResponse.redirect(homeUrl);
        applyAuthCookies(response, refreshed, secure);
        return response;
      }
    }
    return NextResponse.redirect(homeUrl);
  }

  return NextResponse.next();
}
