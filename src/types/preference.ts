export type PreferenceSource = "system" | "user";

export interface PreferenceOption {
  id: string;
  code: string;
  name: string;
  description: string | null;
  source: PreferenceSource;
  sortOrder: number;
}

export interface PreferenceCategory {
  id: string;
  code: string;
  name: string;
  description: string | null;
  sortOrder: number;
  options: PreferenceOption[];
}

export interface PreferenceCatalogResponse {
  categories: PreferenceCategory[];
}

export interface CreatePreferenceOptionPayload {
  name: string;
  description?: string | null;
}

export interface UpdateRiderPreferencesPayload {
  optionIds: string[];
}
