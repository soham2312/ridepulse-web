import type { RiderProfile } from "@/types/rider";

export interface GoogleAuthRequest {
  idToken?: string;
  accessToken?: string;
}

export interface GooglePrefill {
  displayName: string | null;
  avatarUrl: string | null;
  suggestedUsername: string;
}

export type GoogleAuthStatus = "AUTHENTICATED" | "ONBOARDING_REQUIRED";

export interface GoogleAuthResponse {
  status: GoogleAuthStatus;
  token: string | null;
  rider: RiderProfile | null;
  onboardingToken: string | null;
  prefill: GooglePrefill | null;
}

export interface OnboardingSessionDraft {
  onboardingToken: string;
  prefill: GooglePrefill;
  sourceIntent?: "login" | "signup";
}

export interface CompleteSignupPayload {
  onboardingToken: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  bikeModel: string;
  optionIds: string[];
}

export interface AuthSessionResponse {
  token: string;
  rider: RiderProfile;
}

export interface GoogleCredentialResponse {
  credential: string;
  select_by?: string;
}
