import { baseApi } from "@/api/client";
import type { UpdateRiderPreferencesPayload } from "@/types/preference";
import type {
  PublicRiderProfile,
  RiderPreference,
  RiderProfile,
  UpdateRiderPayload,
  UsernameAvailabilityResponse,
} from "@/types/rider";

export const ridersApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getCurrentRider: build.query<RiderProfile, void>({
      query: () => "/api/riders/me",
      providesTags: ["Rider"],
    }),
    getRiderProfileById: build.query<PublicRiderProfile, number>({
      query: (riderId) => `/api/riders/${riderId}`,
      providesTags: (_res, _err, riderId) => [
        { type: "Rider", id: riderId },
        "Rides",
      ],
    }),
    checkUsernameAvailability: build.query<UsernameAvailabilityResponse, string>({
      query: (username) =>
        `/api/riders/check-username?username=${encodeURIComponent(username.trim())}`,
    }),
    updateCurrentRider: build.mutation<RiderProfile, UpdateRiderPayload>({
      query: (body) => ({
        url: "/api/riders/me",
        method: "PUT",
        body,
      }),
      invalidatesTags: (res) =>
        res
          ? [{ type: "Rider", id: res.id }, "Rider", "Rides"]
          : ["Rider", "Rides"],
      async onQueryStarted(patch, { dispatch, queryFulfilled }) {
        // Optimistic UI update for zero-latency profile & avatar edits
        const patchResult = dispatch(
          ridersApi.util.updateQueryData("getCurrentRider", undefined, (draft) => {
            draft.username = patch.username;
            draft.displayName = patch.displayName || null;
            draft.avatarUrl = patch.avatarUrl;
            draft.bikeModel = patch.bikeModel || null;
          })
        );
        try {
          const { data } = await queryFulfilled;
          dispatch(
            ridersApi.util.upsertQueryData("getCurrentRider", undefined, data)
          );
          dispatch(
            ridersApi.util.updateQueryData(
              "getRiderProfileById",
              data.id,
              (draft) => {
                draft.username = data.username;
                draft.displayName = data.displayName;
                draft.avatarUrl = data.avatarUrl;
                draft.bikeModel = data.bikeModel;
              }
            )
          );
        } catch {
          patchResult.undo();
        }
      },
    }),
    replaceCurrentRiderPreferences: build.mutation<
      RiderPreference[],
      UpdateRiderPreferencesPayload
    >({
      query: (body) => ({
        url: "/api/riders/me/preferences",
        method: "PUT",
        body,
      }),
      invalidatesTags: ["Rider", "Rides", "FriendSuggestions"],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data: updatedPrefs } = await queryFulfilled;
          dispatch(
            ridersApi.util.updateQueryData("getCurrentRider", undefined, (draft) => {
              draft.preferences = updatedPrefs;
              if (updatedPrefs.length > 0) {
                draft.onboardingCompleted = true;
              }
            })
          );
        } catch {
          // Handled by caller
        }
      },
    }),
  }),
  overrideExisting: false,
});

export const {
  useGetCurrentRiderQuery,
  useGetRiderProfileByIdQuery,
  useLazyCheckUsernameAvailabilityQuery,
  useUpdateCurrentRiderMutation,
  useReplaceCurrentRiderPreferencesMutation,
} = ridersApi;
