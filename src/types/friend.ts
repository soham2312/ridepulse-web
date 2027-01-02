export type FriendshipStatus =
  | "SELF"
  | "NONE"
  | "PENDING_SENT"
  | "PENDING_RECEIVED"
  | "FRIENDS"
  | "BLOCKED";

export interface FriendSummary {
  riderId: number;
  username: string;
  displayName: string | null;
  avatarUrl: string | null;
  bikeModel: string | null;
  sharedRidesCount: number;
  friendsSince: string;
}

export interface FriendRequestItem {
  friendshipId: number;
  riderId: number;
  username: string;
  displayName: string | null;
  avatarUrl: string | null;
  bikeModel: string | null;
  direction: "INCOMING" | "OUTGOING" | string;
  createdAt: string;
}

export interface FriendSuggestion {
  riderId: number;
  username: string;
  displayName: string | null;
  avatarUrl: string | null;
  bikeModel: string | null;
  sharedRidesCount: number;
  dnaOverlapCount: number;
}

export interface FriendsOverviewResponse {
  friends: FriendSummary[];
  incomingRequests: FriendRequestItem[];
  outgoingRequests: FriendRequestItem[];
}

export interface FriendshipStatusResponse {
  targetRiderId: number;
  status: FriendshipStatus | string;
}

export interface InviteFriendsPayload {
  rideId: number;
  friendRiderIds: number[];
}

export interface InviteFriendsResponse {
  rideId: number;
  invitedCount: number;
}
