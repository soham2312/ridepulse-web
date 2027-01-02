/**
 * Centralized, sanitized public environment configuration.
 * Automatically strips accidental quotes, `KEY=` prefixes, whitespace, and trailing slashes.
 */

const DEFAULT_API_BASE_URL = "https://ridepulse-api-s8w3.onrender.com";

export function normalizeBaseUrl(rawUrl: string | undefined): string {
  let candidate = (rawUrl || DEFAULT_API_BASE_URL).trim();
  if (candidate.startsWith("NEXT_PUBLIC_API_URL=")) {
    candidate = candidate.slice("NEXT_PUBLIC_API_URL=".length).trim();
  }
  candidate = candidate.replace(/^["']+|["']+$/g, "").trim();
  return candidate.replace(/\/+$/, "");
}

export function sanitizeGoogleClientId(rawId: string | undefined): string {
  if (!rawId) return "";
  let cleaned = rawId.trim();
  if (cleaned.startsWith("NEXT_PUBLIC_GOOGLE_CLIENT_ID=")) {
    cleaned = cleaned.slice("NEXT_PUBLIC_GOOGLE_CLIENT_ID=".length).trim();
  } else if (cleaned.startsWith("GOOGLE_CLIENT_ID=")) {
    cleaned = cleaned.slice("GOOGLE_CLIENT_ID=".length).trim();
  }
  return cleaned.replace(/^["']+|["']+$/g, "").trim();
}

const sanitizedClientId = sanitizeGoogleClientId(
  process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID
);

export const ENV = {
  API_BASE_URL: normalizeBaseUrl(process.env.NEXT_PUBLIC_API_URL),
  GOOGLE_CLIENT_ID: sanitizedClientId,
  IS_GOOGLE_CLIENT_ID_VALID:
    sanitizedClientId.length > 20 &&
    sanitizedClientId.endsWith(".apps.googleusercontent.com"),
} as const;

export const STORAGE_KEYS = {
  AUTH_TOKEN: "ridepulse:auth_token:v1",
  ONBOARDING_DRAFT: "ridepulse:onboarding_draft:v1",
  GOOGLE_OAUTH_STATE: "ridepulse:google_oauth_state:v1",
  THEME: "ridepulse:theme:v1",
} as const;
