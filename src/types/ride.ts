import type { RideChangeSummary } from "@/types/notification";

export type RideStatus = "planned" | "active" | "completed" | "cancelled";

export type TripFilterTab = "all" | "active" | "planned" | "completed";

export type StopType = "meetup" | "fuel" | "food" | "viewpoint" | "destination";

export interface RideSummary {
  id: number;
  creatorId: number;
  hostUsername: string;
  hostAvatarUrl: string | null;
  title: string;
  description: string | null;
  routeSummary: string | null;
  rideStyle: string;
  distanceKm: number | null;
  maxRiders: number | null;
  participantCount: number;
  stopCount: number;
  joinedByMe: boolean;
  status: RideStatus | string;
  startTime: string;
  tags: string[];
  hostedByFriend?: boolean;
  joinedFriendCount?: number;
  joinedFriendUsernames?: string[];
}

export interface RideParticipant {
  riderId: number;
  username: string;
  displayName: string | null;
  avatarUrl: string | null;
  bikeModel: string | null;
  role: "host" | "rider" | string;
  joinedAt: string;
}

export interface RideStop {
  id: number;
  name: string;
  stopType: StopType | string;
  lat: number;
  lng: number;
  orderIndex: number;
  plannedArrival: string | null;
}

export interface RideDetailResponse {
  ride: RideSummary;
  participants: RideParticipant[];
  stops: RideStop[];
  hostPhone?: string | null;
  latestChange?: RideChangeSummary | null;
}

export interface CreateRideStopPayload {
  name: string;
  stopType: StopType;
  lat?: number;
  lng?: number;
  plannedArrival?: string | null;
}

export interface CreateRidePayload {
  title: string;
  description?: string;
  routeSummary: string;
  rideStyle: "chill" | "touring" | "spirited";
  distanceKm?: number | null;
  startTime: string;
  maxRiders?: number | null;
  optionIds: number[];
  stops: CreateRideStopPayload[];
  hostPhone?: string | null;
}

export interface UpdateRidePayload {
  rideId: number;
  title?: string;
  description?: string | null;
  routeSummary?: string;
  rideStyle?: "chill" | "touring" | "spirited";
  distanceKm?: number | null;
  startTime?: string;
  maxRiders?: number | null;
  status?: RideStatus;
  hostPhone?: string | null;
  hostNote?: string | null;
  optionIds?: number[];
  stops?: CreateRideStopPayload[];
}

export interface ListRidesParams {
  status?: TripFilterTab;
  optionCode?: string;
  friendsOnly?: boolean;
  sort?: "recommended" | "default";
}

export interface CompleteRidePayload {
  rideId: number;
  actualDistanceKm?: number | null;
  completionNote?: string | null;
}
