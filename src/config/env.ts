/**
 * Centralized, normalized public environment configuration.
 * All public env reads go through this file instead of scattering `process.env` across components.
 */

const DEFAULT_API_BASE_URL = "https://ridepulse-api-s8w3.onrender.com";

export function normalizeBaseUrl(rawUrl: string | undefined): string {
  const candidate = (rawUrl || DEFAULT_API_BASE_URL).trim();
  return candidate.replace(/\/+$/, "");
}

export const ENV = {
  API_BASE_URL: normalizeBaseUrl(process.env.NEXT_PUBLIC_API_URL),
  GOOGLE_CLIENT_ID: (process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "").trim(),
} as const;

export const STORAGE_KEYS = {
  /** Versioned key so future auth token schema changes can invalidate cleanly */
  AUTH_TOKEN: "ridepulse:auth_token:v1",
} as const;
