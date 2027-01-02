import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { ENV } from "@/config/env";
import type { ApiErrorPayload } from "@/types/api";

interface StateWithAuth {
  auth: {
    token: string | null;
  };
}

/**
 * Shared RTK Query base API client.
 * - Keeps unused cached responses for 5 minutes (`keepUnusedDataFor: 300`) so page
 *   transitions between Home, Login, Onboarding, and Profile render in 0ms.
 * - Automatically attaches `Authorization: Bearer <jwt>` when authenticated.
 */
export const baseApi = createApi({
  reducerPath: "ridepulseApi",
  baseQuery: fetchBaseQuery({
    baseUrl: ENV.API_BASE_URL,
    prepareHeaders: (headers, { getState }) => {
      const token = (getState() as StateWithAuth).auth.token;
      if (token) {
        headers.set("Authorization", `Bearer ${token}`);
      }
      return headers;
    },
  }),
  keepUnusedDataFor: 300,
  refetchOnFocus: false,
  refetchOnReconnect: true,
  tagTypes: [
    "Rider",
    "Preferences",
    "Rides",
    "Notifications",
    "Friends",
    "FriendSuggestions",
    "Health",
  ],
  endpoints: () => ({}),
});

export function extractApiErrorMessage(
  error: unknown,
  fallback = "Something went wrong. Please try again."
): string {
  if (!error) return fallback;
  if (typeof error === "string") return error;
  if (error instanceof Error) return error.message;

  if (typeof error === "object") {
    const maybeFetchErr = error as {
      status?: number | string;
      error?: string;
      data?: ApiErrorPayload | string;
    };

    if (typeof maybeFetchErr.data === "object" && maybeFetchErr.data?.message) {
      return maybeFetchErr.data.message;
    }
    if (typeof maybeFetchErr.data === "string" && maybeFetchErr.data.trim()) {
      return maybeFetchErr.data;
    }
    if (maybeFetchErr.status === "FETCH_ERROR") {
      return "Backend is waking up or unreachable. Please wait a few seconds and try again.";
    }
    if (maybeFetchErr.error) {
      return maybeFetchErr.error;
    }
  }

  return fallback;
}
