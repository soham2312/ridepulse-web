export const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "https://ridepulse-api-s8w3.onrender.com"
).replace(/\/+$/, "");

export const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "";

export interface HealthResponse {
  status: string;
  service: string;
  database: string;
  timestamp: string;
  dbError?: string;
}

export interface PreferenceOption {
  id: string;
  code: string;
  name: string;
  description: string | null;
  source: "system" | "user";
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

export interface RiderPreference {
  categoryCode: string;
  categoryName: string;
  optionId: string;
  optionCode: string;
  optionName: string;
}

export interface RiderProfile {
  id: string;
  username: string;
  displayName: string | null;
  avatarUrl: string | null;
  bikeModel: string | null;
  onboardingCompleted: boolean;
  preferences: RiderPreference[];
}

export interface AuthResponse {
  token: string;
  isNewRider: boolean;
  rider: Omit<RiderProfile, "preferences">;
}

export interface RideSummary {
  id: string;
  title: string;
  description: string | null;
  routeSummary: string | null;
  rideStyle: string;
  distanceKm: number | null;
  status: string;
  startTime: string;
  tags: string[];
}

async function request<T>(path: string, init?: RequestInit, token?: string | null): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(init?.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers,
    cache: "no-store",
  });
  if (!res.ok) {
    let message = `HTTP ${res.status}`;
    try {
      const errBody = await res.json();
      if (errBody?.message) {
        message = errBody.message;
      }
    } catch {
      // ignore non-JSON error body
    }
    throw new Error(message);
  }
  return res.json() as Promise<T>;
}

export const api = {
  health: () => request<HealthResponse>("/api/health"),
  loginWithGoogle: (idToken: string) =>
    request<AuthResponse>("/api/auth/google", {
      method: "POST",
      body: JSON.stringify({ idToken }),
    }),
  getPreferencesCatalog: () =>
    request<{ categories: PreferenceCategory[] }>("/api/preferences"),
  addPreferenceOption: (
    token: string,
    categoryCode: string,
    name: string,
    description?: string
  ) =>
    request<PreferenceOption>(
      `/api/preferences/${encodeURIComponent(categoryCode)}/options`,
      {
        method: "POST",
        body: JSON.stringify({ name, description: description || null }),
      },
      token
    ),
  getMe: (token: string) => request<RiderProfile>("/api/riders/me", undefined, token),
  updateMe: (
    token: string,
    body: { username: string; displayName: string; bikeModel: string }
  ) =>
    request<RiderProfile>(
      "/api/riders/me",
      { method: "PUT", body: JSON.stringify(body) },
      token
    ),
  updateMyPreferences: (token: string, optionIds: string[]) =>
    request<RiderPreference[]>(
      "/api/riders/me/preferences",
      { method: "PUT", body: JSON.stringify({ optionIds }) },
      token
    ),
  listRides: (status = "completed", optionCode?: string) => {
    const params = new URLSearchParams({ status });
    if (optionCode) {
      params.set("optionCode", optionCode);
    }
    return request<RideSummary[]>(`/api/rides?${params.toString()}`);
  },
};
