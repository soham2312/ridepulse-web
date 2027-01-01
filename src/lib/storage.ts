import { STORAGE_KEYS } from "@/config/env";
import type { OnboardingSessionDraft } from "@/types/auth";

export function getStoredAuthToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
  } catch {
    return null;
  }
}

export function setStoredAuthToken(token: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, token);
  } catch {
    // Ignore storage write errors in restricted browsing modes
  }
}

export function clearStoredAuthToken(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(STORAGE_KEYS.AUTH_TOKEN);
  } catch {
    // Ignore storage removal errors
  }
}

export function getStoredOnboardingDraft(): OnboardingSessionDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEYS.ONBOARDING_DRAFT);
    if (!raw) return null;
    return JSON.parse(raw) as OnboardingSessionDraft;
  } catch {
    return null;
  }
}

export function setStoredOnboardingDraft(draft: OnboardingSessionDraft): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(
      STORAGE_KEYS.ONBOARDING_DRAFT,
      JSON.stringify(draft)
    );
  } catch {
    // Ignore sessionStorage errors
  }
}

export function clearStoredOnboardingDraft(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(STORAGE_KEYS.ONBOARDING_DRAFT);
  } catch {
    // Ignore sessionStorage errors
  }
}
