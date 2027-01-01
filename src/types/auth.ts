import type { RiderSummary } from "@/types/rider";

export interface GoogleAuthRequest {
  idToken: string;
}

export interface AuthResponse {
  token: string;
  isNewRider: boolean;
  rider: RiderSummary;
}

export interface GoogleCredentialResponse {
  credential: string;
  select_by?: string;
}
