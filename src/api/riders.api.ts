import { apiRequest } from "@/api/client";
import type { UpdateRiderPreferencesPayload } from "@/types/preference";
import type {
  RiderPreference,
  RiderProfile,
  UpdateRiderPayload,
} from "@/types/rider";

export function fetchCurrentRider(
  token: string,
  signal?: AbortSignal
): Promise<RiderProfile> {
  return apiRequest<RiderProfile>("/api/riders/me", {
    method: "GET",
    token,
    signal,
  });
}

export function updateCurrentRider(
  token: string,
  payload: UpdateRiderPayload
): Promise<RiderProfile> {
  return apiRequest<RiderProfile>("/api/riders/me", {
    method: "PUT",
    token,
    body: payload,
  });
}

export function fetchCurrentRiderPreferences(
  token: string,
  signal?: AbortSignal
): Promise<RiderPreference[]> {
  return apiRequest<RiderPreference[]>("/api/riders/me/preferences", {
    method: "GET",
    token,
    signal,
  });
}

export function replaceCurrentRiderPreferences(
  token: string,
  payload: UpdateRiderPreferencesPayload
): Promise<RiderPreference[]> {
  return apiRequest<RiderPreference[]>("/api/riders/me/preferences", {
    method: "PUT",
    token,
    body: payload,
  });
}
