import { useState, useEffect } from "react";

/**
 * Detects the visitor's country code (ISO 3166-1 alpha-2) from their IP
 * using GeoJS (https, CORS-enabled, no API key). Returns null if unavailable
 * (localhost, error, etc.).
 *
 * NOTE: must be an HTTPS endpoint — the app is served over HTTPS, so an
 * http:// geolocation request gets blocked as mixed content and never resolves.
 */
export function useIpCountry(): string | null {
  const [country, setCountry] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch("https://get.geojs.io/v1/ip/country.json", { signal: controller.signal })
      .then((r) => r.json())
      .then((d: { country?: string }) => {
        if (d.country) setCountry(d.country.toUpperCase());
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  return country;
}
