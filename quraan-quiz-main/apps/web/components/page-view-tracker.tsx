"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3000/api/v1";

const SESSION_KEY = "_mhz_visit";

/**
 * Records ONE visit per browser session (sessionStorage resets on tab close).
 * Multiple page navigations within the same session count as a single visit.
 * Fire-and-forget — errors are silently ignored.
 */
export function PageViewTracker() {
  const pathname = usePathname();

  useEffect(() => {
    // Already tracked this session — do nothing
    if (typeof sessionStorage !== "undefined" && sessionStorage.getItem(SESSION_KEY)) {
      return;
    }

    sessionStorage?.setItem(SESSION_KEY, "1");

    fetch(`${API_URL}/tracking/visit`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path: pathname }),
      keepalive: true,
    }).catch(() => {
      // Intentionally silent
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Run only on mount — not on every navigation

  return null;
}
