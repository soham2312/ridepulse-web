import { baseApi } from "@/api/client";
import { ridersApi } from "@/api/riders.api";
import { normalizeRidesList } from "@/lib/normalizedEntitySync";
import type {
  CompleteRidePayload,
  CreateRidePayload,
  ListRidesParams,
  RideDetailResponse,
  RideSummary,
  UpdateRidePayload,
} from "@/types/ride";

export const ridesApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getRides: build.query<RideSummary[], ListRidesParams | void>({
      query: (params) => {
        const searchParams = new URLSearchParams({
          status: params?.status ?? "all",
        });
        if (params?.optionCode) {
          searchParams.set("optionCode", params.optionCode);
        }
        if (params?.friendsOnly) {
          searchParams.set("friendsOnly", "true");
        }
        if (params?.sort && params.sort !== "default") {
          searchParams.set("sort", params.sort);
        }
        return `/api/rides?${searchParams.toString()}`;
      },
      transformResponse: (response: RideSummary[]) =>
        normalizeRidesList(response),
      providesTags: (result) =>
        result
          ? ["Rides", ...result.map((r) => ({ type: "Rides" as const, id: r.id }))]
          : ["Rides"],
    }),
    getRideDetail: build.query<RideDetailResponse, number>({
      query: (rideId) => `/api/rides/${rideId}`,
      providesTags: (_res, _err, rideId) => [{ type: "Rides", id: rideId }],
    }),
    createRide: build.mutation<RideDetailResponse, CreateRidePayload>({
      query: (body) => ({
        url: "/api/rides",
        method: "POST",
        body,
      }),
      invalidatesTags: ["Rides", "Rider"],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(
            ridesApi.util.upsertQueryData("getRideDetail", data.ride.id, data)
          );
          dispatch(
            ridesApi.util.updateQueryData(
              "getRides",
              { status: "all" },
              (draft) => {
                if (!draft.some((r) => r.id === data.ride.id)) {
                  draft.unshift(data.ride);
                }
              }
            )
          );
          dispatch(
            ridersApi.util.updateQueryData(
              "getRiderProfileById",
              data.ride.creatorId,
              (draft) => {
                if (!draft.rides.some((r) => r.id === data.ride.id)) {
                  draft.rides.unshift(data.ride);
                }
              }
            )
          );
        } catch {
          // Error handled by caller
        }
      },
    }),
    updateRide: build.mutation<RideDetailResponse, UpdateRidePayload>({
      query: ({ rideId, ...body }) => ({
        url: `/api/rides/${rideId}`,
        method: "PUT",
        body,
      }),
      invalidatesTags: ["Rides"],
      async onQueryStarted({ rideId }, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(ridesApi.util.upsertQueryData("getRideDetail", rideId, data));
          dispatch(
            ridesApi.util.updateQueryData(
              "getRides",
              { status: "all" },
              (draft) => {
                const idx = draft.findIndex((r) => r.id === rideId);
                if (idx !== -1) {
                  if (data.ride.status === "cancelled") {
                    draft.splice(idx, 1);
                  } else {
                    draft[idx] = data.ride;
                  }
                }
              }
            )
          );
        } catch {
          // Error handled by caller
        }
      },
    }),
    joinRide: build.mutation<RideDetailResponse, number>({
      query: (rideId) => ({
        url: `/api/rides/${rideId}/join`,
        method: "POST",
      }),
      invalidatesTags: (_res, _err, rideId) => [
        "Rides",
        { type: "Rides", id: rideId },
        "Rider",
      ],
      async onQueryStarted(rideId, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(
            ridesApi.util.upsertQueryData("getRideDetail", rideId, data)
          );
          dispatch(
            ridesApi.util.updateQueryData("getRides", { status: "all" }, (draft) => {
              const target = draft.find((r) => r.id === rideId);
              if (target) {
                target.participantCount = data.ride.participantCount;
                target.joinedByMe = data.ride.joinedByMe;
              }
            })
          );
        } catch {
          // Error handled by caller
        }
      },
    }),
    leaveRide: build.mutation<RideDetailResponse, number>({
      query: (rideId) => ({
        url: `/api/rides/${rideId}/join`,
        method: "DELETE",
      }),
      invalidatesTags: (_res, _err, rideId) => [
        "Rides",
        { type: "Rides", id: rideId },
        "Rider",
      ],
      async onQueryStarted(rideId, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(
            ridesApi.util.upsertQueryData("getRideDetail", rideId, data)
          );
          dispatch(
            ridesApi.util.updateQueryData("getRides", { status: "all" }, (draft) => {
              const target = draft.find((r) => r.id === rideId);
              if (target) {
                target.participantCount = data.ride.participantCount;
                target.joinedByMe = data.ride.joinedByMe;
              }
            })
          );
        } catch {
          // Error handled by caller
        }
      },
    }),
    startRide: build.mutation<RideDetailResponse, number>({
      query: (rideId) => ({
        url: `/api/rides/${rideId}/start`,
        method: "POST",
      }),
      invalidatesTags: ["Rides", "Notifications"],
      async onQueryStarted(rideId, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(ridesApi.util.upsertQueryData("getRideDetail", rideId, data));
          dispatch(
            ridesApi.util.updateQueryData("getRides", { status: "all" }, (draft) => {
              const idx = draft.findIndex((r) => r.id === rideId);
              if (idx !== -1) {
                draft[idx] = data.ride;
              }
            })
          );
        } catch {
          // Error handled by caller
        }
      },
    }),
    completeRide: build.mutation<RideDetailResponse, CompleteRidePayload>({
      query: ({ rideId, ...body }) => ({
        url: `/api/rides/${rideId}/complete`,
        method: "POST",
        body,
      }),
      invalidatesTags: [
        "Rides",
        "Friends",
        "FriendSuggestions",
        "Notifications",
      ],
      async onQueryStarted({ rideId }, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(ridesApi.util.upsertQueryData("getRideDetail", rideId, data));
          dispatch(
            ridesApi.util.updateQueryData("getRides", { status: "all" }, (draft) => {
              const idx = draft.findIndex((r) => r.id === rideId);
              if (idx !== -1) {
                draft[idx] = data.ride;
              }
            })
          );
        } catch {
          // Error handled by caller
        }
      },
    }),
  }),
  overrideExisting: false,
});

export const {
  useGetRidesQuery,
  useGetRideDetailQuery,
  useCreateRideMutation,
  useUpdateRideMutation,
  useJoinRideMutation,
  useLeaveRideMutation,
  useStartRideMutation,
  useCompleteRideMutation,
} = ridesApi;
