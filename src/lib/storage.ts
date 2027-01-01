import { STORAGE_KEYS } from "@/config/env";

/**
 * Safe browser storage helpers for the RidePulse session JWT.
 * Guards against SSR (`typeof window === "undefined"`) and storage quota/privacy errors.
 */
export function getStoredAuthToken(): string | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    return window.localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
  } catch {
    return null;
  }
}

export function setStoredAuthToken(token: string): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.localStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, token);
  } catch {
    // Ignore storage write errors in restricted browsing modes
  }
}

export function clearStoredAuthToken(): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.localStorage.removeItem(STORAGE_KEYS.AUTH_TOKEN);
  } catch {
    // Ignore storage removal errors
  }
}
