import { baseApi } from "@/api/client";
import type {
  AuthSessionResponse,
  CompleteSignupPayload,
  GoogleAuthRequest,
  GoogleAuthResponse,
} from "@/types/auth";

export const authApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    authenticateWithGoogle: build.mutation<GoogleAuthResponse, GoogleAuthRequest>({
      query: (body) => ({
        url: "/api/auth/google",
        method: "POST",
        body,
      }),
      invalidatesTags: (result) =>
        result?.status === "AUTHENTICATED" ? ["Rider"] : [],
    }),
    completeGoogleSignup: build.mutation<AuthSessionResponse, CompleteSignupPayload>({
      query: (body) => ({
        url: "/api/auth/complete-signup",
        method: "POST",
        body,
      }),
      invalidatesTags: ["Rider"],
    }),
  }),
  overrideExisting: false,
});

export const {
  useAuthenticateWithGoogleMutation,
  useCompleteGoogleSignupMutation,
} = authApi;
