"use client";

import { useCallback, useEffect, useState } from "react";
import { authenticateWithGoogle } from "@/api/auth.api";
import { ApiError } from "@/api/client";
import { createCategoryPreferenceOption } from "@/api/preferences.api";
import {
  fetchCurrentRider,
  replaceCurrentRiderPreferences,
  updateCurrentRider,
} from "@/api/riders.api";
import {
  clearStoredAuthToken,
  getStoredAuthToken,
  setStoredAuthToken,
} from "@/lib/storage";
import type { RiderProfile, UpdateRiderPayload } from "@/types/rider";

export interface FeedbackNotice {
  kind: "success" | "error";
  message: string;
}

export interface UseRiderSessionResult {
  token: string | null;
  rider: RiderProfile | null;
  selectedOptionIds: ReadonlySet<string>;
  isRestoringSession: boolean;
  isSaving: boolean;
  notice: FeedbackNotice | null;
  dismissNotice: () => void;
  signInWithGoogleCredential: (credential: string) => Promise<void>;
  togglePreferenceOption: (optionId: string) => void;
  saveProfileAndPreferences: (payload: UpdateRiderPayload) => Promise<void>;
  addCustomOption: (
    categoryCode: string,
    optionName: string,
    onCatalogUpdated: () => Promise<void>
  ) => Promise<boolean>;
  signOut: () => void;
}

export function useRiderSession(): UseRiderSessionResult {
  const [token, setToken] = useState<string | null>(null);
  const [rider, setRider] = useState<RiderProfile | null>(null);
  const [selectedOptionIds, setSelectedOptionIds] = useState<Set<string>>(() => new Set());
  const [isRestoringSession, setIsRestoringSession] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [notice, setNotice] = useState<FeedbackNotice | null>(null);

  const dismissNotice = useCallback(() => setNotice(null), []);

  const hydrateRider = useCallback(async (jwt: string, signal?: AbortSignal) => {
    const profile = await fetchCurrentRider(jwt, signal);
    setRider(profile);
    setSelectedOptionIds(new Set(profile.preferences.map((pref) => pref.optionId)));
    return profile;
  }, []);

  useEffect(() => {
    const storedToken = getStoredAuthToken();
    if (!storedToken) {
      setIsRestoringSession(false);
      return;
    }

    const controller = new AbortController();
    setToken(storedToken);

    hydrateRider(storedToken, controller.signal)
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        if (err instanceof ApiError && err.status === 401) {
          clearStoredAuthToken();
          setToken(null);
          setRider(null);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsRestoringSession(false);
        }
      });

    return () => controller.abort();
  }, [hydrateRider]);

  const signInWithGoogleCredential = useCallback(
    async (credential: string) => {
      setNotice(null);
      try {
        const auth = await authenticateWithGoogle({ idToken: credential });
        setStoredAuthToken(auth.token);
        setToken(auth.token);
        await hydrateRider(auth.token);
        setNotice({
          kind: "success",
          message: auth.isNewRider
            ? "Welcome to RidePulse! Set your handle, bike, and ride preferences below."
            : `Welcome back, @${auth.rider.username}!`,
        });
      } catch (err) {
        setNotice({
          kind: "error",
          message: err instanceof Error ? err.message : "Google sign-in failed",
        });
      }
    },
    [hydrateRider]
  );

  const togglePreferenceOption = useCallback((optionId: string) => {
    setSelectedOptionIds((prev) => {
      const next = new Set(prev);
      if (next.has(optionId)) {
        next.delete(optionId);
      } else {
        next.add(optionId);
      }
      return next;
    });
  }, []);

  const saveProfileAndPreferences = useCallback(
    async (payload: UpdateRiderPayload) => {
      if (!token) return;
      setIsSaving(true);
      setNotice(null);
      try {
        await updateCurrentRider(token, payload);
        await replaceCurrentRiderPreferences(token, {
          optionIds: Array.from(selectedOptionIds),
        });
        await hydrateRider(token);
        setNotice({
          kind: "success",
          message: "Your rider profile and preferences have been saved.",
        });
      } catch (err) {
        setNotice({
          kind: "error",
          message: err instanceof Error ? err.message : "Could not save your changes",
        });
      } finally {
        setIsSaving(false);
      }
    },
    [token, selectedOptionIds, hydrateRider]
  );

  const addCustomOption = useCallback(
    async (
      categoryCode: string,
      optionName: string,
      onCatalogUpdated: () => Promise<void>
    ): Promise<boolean> => {
      if (!token) return false;
      const trimmed = optionName.trim();
      if (!trimmed) return false;

      setNotice(null);
      try {
        const created = await createCategoryPreferenceOption(token, categoryCode, {
          name: trimmed,
        });
        setSelectedOptionIds((prev) => new Set(prev).add(created.id));
        await onCatalogUpdated();
        setNotice({
          kind: "success",
          message: `Added "${created.name}" to your selected preferences.`,
        });
        return true;
      } catch (err) {
        setNotice({
          kind: "error",
          message: err instanceof Error ? err.message : "Could not add custom preference",
        });
        return false;
      }
    },
    [token]
  );

  const signOut = useCallback(() => {
    clearStoredAuthToken();
    setToken(null);
    setRider(null);
    setSelectedOptionIds(new Set());
    setNotice({ kind: "success", message: "Signed out of RidePulse." });
  }, []);

  return {
    token,
    rider,
    selectedOptionIds,
    isRestoringSession,
    isSaving,
    notice,
    dismissNotice,
    signInWithGoogleCredential,
    togglePreferenceOption,
    saveProfileAndPreferences,
    addCustomOption,
    signOut,
  };
}
