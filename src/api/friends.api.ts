import { baseApi } from "@/api/client";
import type {
  FriendSuggestion,
  FriendsOverviewResponse,
  FriendshipStatusResponse,
  InviteFriendsPayload,
  InviteFriendsResponse,
} from "@/types/friend";

export const friendsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getFriendsOverview: build.query<FriendsOverviewResponse, void>({
      query: () => "/api/friends",
      providesTags: ["Friends"],
    }),
    getFriendSuggestions: build.query<FriendSuggestion[], void>({
      query: () => "/api/friends/suggestions",
      providesTags: ["FriendSuggestions"],
    }),
    getFriendshipStatus: build.query<FriendshipStatusResponse, number>({
      query: (targetRiderId) => `/api/friends/status/${targetRiderId}`,
      providesTags: (_res, _err, targetRiderId) => [
        { type: "Friends", id: targetRiderId },
      ],
    }),
    sendFriendRequest: build.mutation<FriendshipStatusResponse, number>({
      query: (targetRiderId) => ({
        url: `/api/friends/${targetRiderId}`,
        method: "POST",
      }),
      invalidatesTags: (_res, _err, targetRiderId) => [
        "Friends",
        { type: "Friends", id: targetRiderId },
        "FriendSuggestions",
        "Rides",
        "Notifications",
      ],
    }),
    acceptFriendRequest: build.mutation<FriendshipStatusResponse, number>({
      query: (targetRiderId) => ({
        url: `/api/friends/${targetRiderId}/accept`,
        method: "POST",
      }),
      invalidatesTags: (_res, _err, targetRiderId) => [
        "Friends",
        { type: "Friends", id: targetRiderId },
        "FriendSuggestions",
        "Rides",
        "Notifications",
      ],
    }),
    declineFriendRequest: build.mutation<FriendshipStatusResponse, number>({
      query: (targetRiderId) => ({
        url: `/api/friends/${targetRiderId}/decline`,
        method: "POST",
      }),
      invalidatesTags: (_res, _err, targetRiderId) => [
        "Friends",
        { type: "Friends", id: targetRiderId },
        "FriendSuggestions",
        "Notifications",
      ],
    }),
    removeFriend: build.mutation<FriendshipStatusResponse, number>({
      query: (targetRiderId) => ({
        url: `/api/friends/${targetRiderId}`,
        method: "DELETE",
      }),
      invalidatesTags: (_res, _err, targetRiderId) => [
        "Friends",
        { type: "Friends", id: targetRiderId },
        "FriendSuggestions",
        "Rides",
      ],
    }),
    blockFriend: build.mutation<FriendshipStatusResponse, number>({
      query: (targetRiderId) => ({
        url: `/api/friends/${targetRiderId}/block`,
        method: "POST",
      }),
      invalidatesTags: (_res, _err, targetRiderId) => [
        "Friends",
        { type: "Friends", id: targetRiderId },
        "FriendSuggestions",
        "Rides",
      ],
    }),
    inviteFriendsToRide: build.mutation<
      InviteFriendsResponse,
      InviteFriendsPayload
    >({
      query: ({ rideId, friendRiderIds }) => ({
        url: `/api/rides/${rideId}/invite`,
        method: "POST",
        body: { friendRiderIds },
      }),
    }),
  }),
});

export const {
  useGetFriendsOverviewQuery,
  useGetFriendSuggestionsQuery,
  useGetFriendshipStatusQuery,
  useSendFriendRequestMutation,
  useAcceptFriendRequestMutation,
  useDeclineFriendRequestMutation,
  useRemoveFriendMutation,
  useBlockFriendMutation,
  useInviteFriendsToRideMutation,
} = friendsApi;
