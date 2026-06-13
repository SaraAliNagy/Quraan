"use client";

/**
 * App-level providers for theme, query caching, and auth state.
 */
import * as React from "react";
import { ThemeProvider as NextThemesProvider } from "next-themes";
import { QueryProvider } from "./providers/QueryProvider";
import { AuthProvider } from "@/lib/auth/auth-provider";
import { PageViewTracker } from "./page-view-tracker";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      <QueryProvider>
        <AuthProvider>
          <PageViewTracker />
          {children}
        </AuthProvider>
      </QueryProvider>
    </NextThemesProvider>
  );
}
