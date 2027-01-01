"use client";

import { useEffect, useState } from "react";
import { useLazyCheckUsernameAvailabilityQuery } from "@/api/riders.api";

const HANDLE_REGEX = /^[a-zA-Z0-9_]{3,30}$/;

export interface UsernameCheckState {
  status: "idle" | "invalid" | "checking" | "available" | "taken";
  message: string;
}

export function useDebouncedUsernameCheck(
  rawUsername: string,
  unchangedUsername?: string | null
): UsernameCheckState {
  const trimmed = rawUsername.trim();
  const [triggerCheck, { data, isFetching }] =
    useLazyCheckUsernameAvailabilityQuery();
  const [debounced, setDebounced] = useState<string>(trimmed);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebounced(trimmed);
    }, 260);
    return () => window.clearTimeout(timer);
  }, [trimmed]);

  useEffect(() => {
    if (!debounced || !HANDLE_REGEX.test(debounced)) return;
    if (
      unchangedUsername &&
      debounced.toLowerCase() === unchangedUsername.toLowerCase()
    ) {
      return;
    }
    // `preferCacheValue: true` avoids duplicate network calls for handles already checked
    void triggerCheck(debounced, true);
  }, [debounced, unchangedUsername, triggerCheck]);

  if (!trimmed) {
    return { status: "idle", message: "Choose a unique @handle (3-30 chars)" };
  }

  if (!HANDLE_REGEX.test(trimmed)) {
    return {
      status: "invalid",
      message: "Use 3–30 letters, numbers, or underscores only",
    };
  }

  if (
    unchangedUsername &&
    trimmed.toLowerCase() === unchangedUsername.toLowerCase()
  ) {
    return { status: "available", message: "Your current @handle" };
  }

  if (trimmed !== debounced || isFetching || !data || data.username !== debounced) {
    return { status: "checking", message: "Checking availability..." };
  }

  return {
    status: data.available ? "available" : "taken",
    message: data.message,
  };
}
