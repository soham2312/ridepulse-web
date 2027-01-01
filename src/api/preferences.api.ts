import { apiRequest } from "@/api/client";
import type {
  CreatePreferenceOptionPayload,
  PreferenceCatalogResponse,
  PreferenceOption,
} from "@/types/preference";

export function fetchPreferencesCatalog(
  signal?: AbortSignal
): Promise<PreferenceCatalogResponse> {
  return apiRequest<PreferenceCatalogResponse>("/api/preferences", {
    method: "GET",
    signal,
  });
}

export function createCategoryPreferenceOption(
  token: string,
  categoryCode: string,
  payload: CreatePreferenceOptionPayload
): Promise<PreferenceOption> {
  return apiRequest<PreferenceOption>(
    `/api/preferences/${encodeURIComponent(categoryCode)}/options`,
    {
      method: "POST",
      token,
      body: {
        name: payload.name,
        description: payload.description ?? null,
      },
    }
  );
}
