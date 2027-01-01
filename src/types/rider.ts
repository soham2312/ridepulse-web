export interface RiderPreference {
  categoryCode: string;
  categoryName: string;
  optionId: string;
  optionCode: string;
  optionName: string;
}

export interface RiderSummary {
  id: string;
  username: string;
  displayName: string | null;
  avatarUrl: string | null;
  bikeModel: string | null;
  onboardingCompleted: boolean;
}

export interface RiderProfile extends RiderSummary {
  preferences: RiderPreference[];
}

export interface UpdateRiderPayload {
  username: string;
  displayName: string;
  bikeModel: string;
}
