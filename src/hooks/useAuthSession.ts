"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect } from "react";
import {
  useAuthenticateWithGoogleMutation,
  useCompleteGoogleSignupMutation,
} from "@/api/auth.api";
import { baseApi, extractApiErrorMessage } from "@/api/client";
import { ridersApi, useGetCurrentRiderQuery } from "@/api/riders.api";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  clearAuthSession,
  setAuthToken,
  setFlashMessage,
  setOnboardingSession,
  type FlashMessage,
} from "@/store/slices/authSlice";
import type {
  CompleteSignupPayload,
  GoogleAuthRequest,
  OnboardingSessionDraft,
} from "@/types/auth";
import type { RiderProfile } from "@/types/rider";

export interface UseAuthSessionResult {
  token: string | null;
  rider: RiderProfile | null;
  onboardingDraft: OnboardingSessionDraft | null;
  isHydrated: boolean;
  isLoadingRider: boolean;
  isAuthenticating: boolean;
  isCompletingSignup: boolean;
  flashMessage: FlashMessage | null;
  dismissFlash: () => void;
  notify: (message: FlashMessage) => void;
  handleGoogleTokens: (
    tokens: GoogleAuthRequest,
    sourceIntent: "login" | "signup"
  ) => Promise<void>;
  submitOnboarding: (
    payload: Omit<CompleteSignupPayload, "onboardingToken">
  ) => Promise<boolean>;
  signOut: () => void;
}

export function useAuthSession(): UseAuthSessionResult {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { token, onboardingDraft, isHydrated, flashMessage } = useAppSelector(
    (state) => state.auth
  );

  const {
    data: riderData,
    isLoading: isQueryLoading,
    error: riderQueryError,
  } = useGetCurrentRiderQuery(undefined, {
    skip: !isHydrated || !token,
  });

  // Automatically clear expired/revoked tokens if /api/riders/me returns 401
  useEffect(() => {
    if (
      riderQueryError &&
      typeof riderQueryError === "object" &&
      "status" in riderQueryError &&
      riderQueryError.status === 401
    ) {
      dispatch(clearAuthSession());
      dispatch(baseApi.util.resetApiState());
    }
  }, [riderQueryError, dispatch]);

  const [authenticateWithGoogle, { isLoading: isAuthenticating }] =
    useAuthenticateWithGoogleMutation();
  const [completeGoogleSignup, { isLoading: isCompletingSignup }] =
    useCompleteGoogleSignupMutation();

  const dismissFlash = useCallback(() => {
    dispatch(setFlashMessage(null));
  }, [dispatch]);

  const notify = useCallback(
    (message: FlashMessage) => {
      dispatch(setFlashMessage(message));
    },
    [dispatch]
  );

  const handleGoogleTokens = useCallback(
    async (tokens: GoogleAuthRequest, sourceIntent: "login" | "signup") => {
      dispatch(setFlashMessage(null));
      try {
        const result = await authenticateWithGoogle(tokens).unwrap();

        if (result.status === "AUTHENTICATED" && result.token && result.rider) {
          dispatch(setAuthToken(result.token));
          // Seed RTK Query cache immediately so "/" & "/profile" render with 0 extra network hops
          dispatch(
            ridersApi.util.upsertQueryData(
              "getCurrentRider",
              undefined,
              result.rider
            )
          );
          // Revalidate Rides & Rider queries so joinedByMe and auth-gated rider profiles refresh
          dispatch(baseApi.util.invalidateTags(["Rides", "Rider"]));
          dispatch(
            setFlashMessage({
              kind: "success",
              text: `Welcome back, @${result.rider.username}!`,
            })
          );
          router.push("/");
          return;
        }

        if (
          result.status === "ONBOARDING_REQUIRED" &&
          result.onboardingToken &&
          result.prefill
        ) {
          dispatch(
            setOnboardingSession({
              onboardingToken: result.onboardingToken,
              prefill: result.prefill,
              sourceIntent,
            })
          );
          dispatch(
            setFlashMessage({
              kind: "info",
              text:
                sourceIntent === "login"
                  ? "No existing profile found for this Google account — finish creating your rider profile below!"
                  : "Google verified! Customize your avatar, handle, bike, and preferences to create your account.",
            })
          );
          router.push("/onboarding");
          return;
        }

        throw new Error("Unexpected authentication response from server.");
      } catch (err) {
        dispatch(
          setFlashMessage({
            kind: "error",
            text: extractApiErrorMessage(err, "Google authentication failed."),
          })
        );
      }
    },
    [authenticateWithGoogle, dispatch, router]
  );

  const submitOnboarding = useCallback(
    async (
      payload: Omit<CompleteSignupPayload, "onboardingToken">
    ): Promise<boolean> => {
      if (!onboardingDraft?.onboardingToken) {
        dispatch(
          setFlashMessage({
            kind: "error",
            text: "Your Google verification session expired. Please sign up with Google again.",
          })
        );
        router.push("/signup");
        return false;
      }

      dispatch(setFlashMessage(null));
      try {
        const session = await completeGoogleSignup({
          ...payload,
          onboardingToken: onboardingDraft.onboardingToken,
        }).unwrap();

        dispatch(setAuthToken(session.token));
        dispatch(
          ridersApi.util.upsertQueryData(
            "getCurrentRider",
            undefined,
            session.rider
          )
        );
        dispatch(
          setFlashMessage({
            kind: "success",
            text: `Rider profile @${session.rider.username} created! Explore ongoing, upcoming, and completed trips below.`,
          })
        );
        router.push("/");
        return true;
      } catch (err) {
        dispatch(
          setFlashMessage({
            kind: "error",
            text: extractApiErrorMessage(
              err,
              "Could not create your rider profile."
            ),
          })
        );
        return false;
      }
    },
    [completeGoogleSignup, dispatch, onboardingDraft, router]
  );

  const signOut = useCallback(() => {
    dispatch(clearAuthSession());
    dispatch(baseApi.util.resetApiState());
    dispatch(
      setFlashMessage({
        kind: "info",
        text: "Signed out. You are now browsing in guest read-only mode.",
      })
    );
    router.push("/");
  }, [dispatch, router]);

  return {
    token,
    rider: token ? (riderData ?? null) : null,
    onboardingDraft,
    isHydrated,
    isLoadingRider: !isHydrated || (Boolean(token) && isQueryLoading),
    isAuthenticating,
    isCompletingSignup,
    flashMessage,
    dismissFlash,
    notify,
    handleGoogleTokens,
    submitOnboarding,
    signOut,
  };
}
