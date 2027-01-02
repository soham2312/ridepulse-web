import type { RideSummary } from "@/types/ride";

export interface RiderPreference {
  categoryCode: string;
  categoryName: string;
  optionId: number;
  optionCode: string;
  optionName: string;
}

export interface RiderSummary {
  id: number;
  username: string;
  displayName: string | null;
  avatarUrl: string | null;
  bikeModel: string | null;
  onboardingCompleted: boolean;
  createdAt?: string;
}

export interface RiderProfile extends RiderSummary {
  preferences: RiderPreference[];
}

export interface PublicRiderProfile {
  id: number;
  username: string;
  displayName: string | null;
  avatarUrl: string | null;
  bikeModel: string | null;
  createdAt?: string | null;
  preferences: RiderPreference[];
  rides: RideSummary[];
}

export interface UpdateRiderPayload {
  username: string;
  displayName: string;
  avatarUrl: string | null;
  bikeModel: string;
}

export interface UsernameAvailabilityResponse {
  username: string;
  valid: boolean;
  available: boolean;
  message: string;
}
