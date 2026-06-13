/**
 * Helpers for reading structured HTTP errors thrown by the axios API client.
 */

type HttpErrorShape = {
  response?: {
    status?: number;
    headers?: Record<string, string>;
  };
};

/** Returns true when the error is an HTTP 429 Too Many Requests. */
export function isRateLimited(err: unknown): boolean {
  return (err as HttpErrorShape)?.response?.status === 429;
}

/**
 * Reads the `Retry-After` header (seconds) from a 429 response and returns
 * the wait time rounded up to whole minutes. Falls back to 15 if missing.
 */
export function retryAfterMinutes(err: unknown): number {
  const raw = (err as HttpErrorShape)?.response?.headers?.["retry-after"];
  if (!raw) return 180;
  return Math.max(1, Math.ceil(Number(raw) / 60));
}
