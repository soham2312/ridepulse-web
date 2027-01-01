import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import {
  clearStoredAuthToken,
  clearStoredOnboardingDraft,
  getStoredAuthToken,
  getStoredOnboardingDraft,
  setStoredAuthToken,
  setStoredOnboardingDraft,
} from "@/lib/storage";
import type { OnboardingSessionDraft } from "@/types/auth";

export interface FlashMessage {
  kind: "success" | "error" | "info";
  text: string;
}

export interface AuthState {
  token: string | null;
  onboardingDraft: OnboardingSessionDraft | null;
  isHydrated: boolean;
  flashMessage: FlashMessage | null;
}

const initialState: AuthState = {
  token: null,
  onboardingDraft: null,
  isHydrated: false,
  flashMessage: null,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    hydrateAuthFromStorage(state) {
      state.token = getStoredAuthToken();
      state.onboardingDraft = getStoredOnboardingDraft();
      state.isHydrated = true;
    },
    setAuthToken(state, action: PayloadAction<string>) {
      state.token = action.payload;
      state.onboardingDraft = null;
      setStoredAuthToken(action.payload);
      clearStoredOnboardingDraft();
    },
    setOnboardingSession(state, action: PayloadAction<OnboardingSessionDraft>) {
      state.onboardingDraft = action.payload;
      setStoredOnboardingDraft(action.payload);
    },
    clearAuthSession(state) {
      state.token = null;
      state.onboardingDraft = null;
      clearStoredAuthToken();
      clearStoredOnboardingDraft();
    },
    setFlashMessage(state, action: PayloadAction<FlashMessage | null>) {
      state.flashMessage = action.payload;
    },
  },
});

export const {
  hydrateAuthFromStorage,
  setAuthToken,
  setOnboardingSession,
  clearAuthSession,
  setFlashMessage,
} = authSlice.actions;

export const authReducer = authSlice.reducer;
