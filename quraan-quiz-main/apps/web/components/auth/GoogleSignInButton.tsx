"use client";

/**
 * GoogleSignInButton
 *
 * Opens a real Google OAuth popup (via google.accounts.oauth2.initTokenClient).
 * The popup has the browser's own close button and no cooldown restrictions.
 *
 * Flow:
 *  1. GSI script loaded lazily on mount.
 *  2. User clicks button → requestAccessToken({ prompt: 'select_account' })
 *     opens a standard browser popup with Google's account picker.
 *  3. User selects account → callback receives access_token.
 *  4. access_token posted to /auth/google; API calls Google's userinfo
 *     endpoint to verify identity and find/create the user.
 *  5. Closing the popup without signing in is silently ignored (not an error).
 */
import * as React from "react";

declare global {
  interface Window {
    google?: {
      accounts: {
        oauth2: {
          initTokenClient: (config: TokenClientConfig) => TokenClient;
        };
      };
    };
  }
}

interface TokenClientConfig {
  client_id: string;
  scope: string;
  callback: (response: { access_token?: string; error?: string }) => void;
  error_callback?: (error: { type: string }) => void;
}

interface TokenClient {
  requestAccessToken: (options?: { prompt?: string }) => void;
}

interface GoogleSignInButtonProps {
  onSuccess: (accessToken: string) => void;
  onError?: () => void;
  label?: string;
}

const GSI_SCRIPT_SRC = "https://accounts.google.com/gsi/client";

function loadGsiScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (window.google?.accounts?.oauth2) {
      resolve();
      return;
    }

    const existing = document.querySelector(`script[src="${GSI_SCRIPT_SRC}"]`);
    if (existing) {
      const wait = () => {
        if (window.google?.accounts?.oauth2) resolve();
        else setTimeout(wait, 50);
      };
      wait();
      return;
    }

    const script = document.createElement("script");
    script.src = GSI_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Failed to load Google GSI script"));
    document.head.appendChild(script);
  });
}

export function GoogleSignInButton({
  onSuccess,
  onError,
  label = "Continue with Google",
}: GoogleSignInButtonProps) {
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
  const [ready, setReady] = React.useState(false);

  React.useEffect(() => {
    if (!clientId) return;
    let cancelled = false;

    loadGsiScript()
      .then(() => {
        if (!cancelled) setReady(true);
      })
      .catch(() => onError?.());

    return () => {
      cancelled = true;
    };
  }, [clientId, onError]);

  const handleClick = () => {
    if (!clientId || !window.google?.accounts?.oauth2) {
      onError?.();
      return;
    }

    const client = window.google.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: "openid email profile",
      callback: (response) => {
        if (response.access_token) {
          onSuccess(response.access_token);
        } else {
          onError?.();
        }
      },
      error_callback: (error) => {
        // popup_closed means user dismissed — not an error
        if (error.type !== "popup_closed") {
          onError?.();
        }
      },
    });

    client.requestAccessToken({ prompt: "select_account" });
  };

  if (!clientId) return null;

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={!ready}
      className="flex h-11 w-full items-center justify-center gap-3 rounded-xl border border-border/70 bg-background px-4 text-sm font-medium transition-colors hover:bg-muted/40 disabled:cursor-not-allowed disabled:opacity-50"
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        width="18"
        height="18"
        aria-hidden="true"
      >
        <path
          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
          fill="#4285F4"
        />
        <path
          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
          fill="#34A853"
        />
        <path
          d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
          fill="#FBBC05"
        />
        <path
          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
          fill="#EA4335"
        />
      </svg>
      {label}
    </button>
  );
}
