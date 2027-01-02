import { createEntityAdapter } from "@reduxjs/toolkit";
import { baseApi } from "@/api/client";
import { friendsApi } from "@/api/friends.api";
import { ridersApi } from "@/api/riders.api";
import { ridesApi } from "@/api/rides.api";
import type { AppDispatch, RootState } from "@/store/store";
import type { DomainEventPayload } from "@/types/event";
import type { RideSummary } from "@/types/ride";

function statusRank(status: string): number {
  if (status === "active") return 1;
  if (status === "planned") return 2;
  return 3;
}

/**
 * Canonical normalized entity adapter for {@link RideSummary} records keyed by numeric `id`,
 * sorted deterministically to match backend feed ordering (`active` -> `planned` asc -> `completed` desc).
 */
export const ridesEntityAdapter = createEntityAdapter<RideSummary, number>({
  selectId: (ride) => ride.id,
  sortComparer: (a, b) => {
    const tierDiff = statusRank(a.status) - statusRank(b.status);
    if (tierDiff !== 0) return tierDiff;
    const tA = new Date(a.startTime).getTime();
    const tB = new Date(b.startTime).getTime();
    if (a.status === "planned") {
      return tA - tB;
    }
    return tB - tA;
  },
});

export const ridesEntitySelectors = ridesEntityAdapter.getSelectors();

const MAX_RECENT_RIDE_EVENTS = 25;
const recentRideEventsBuffer: Array<{
  receivedAtMs: number;
  event: DomainEventPayload;
}> = [];

/**
 * Normalizes and deduplicates an array of rides through `createEntityAdapter`,
 * replaying any SSE `ride.*` events that arrived while the initial `GET /api/rides` was in flight.
 */
export function normalizeRidesList(rides: RideSummary[]): RideSummary[] {
  const now = Date.now();
  let state = ridesEntityAdapter.setAll(
    ridesEntityAdapter.getInitialState(),
    rides
  );

  for (const buffered of recentRideEventsBuffer) {
    if (now - buffered.receivedAtMs > 10_000) continue;
    const evt = buffered.event;
    if (evt.eventType === "ride.deleted" && evt.entityId !== null) {
      state = ridesEntityAdapter.removeOne(state, evt.entityId);
    } else if (evt.ride && evt.eventType.startsWith("ride.")) {
      const existing = state.entities[evt.ride.id];
      state = ridesEntityAdapter.upsertOne(state, {
        ...existing,
        ...evt.ride,
        joinedByMe: existing?.joinedByMe ?? evt.ride.joinedByMe ?? false,
        hostedByFriend:
          existing?.hostedByFriend ?? evt.ride.hostedByFriend ?? false,
        joinedFriendCount:
          existing?.joinedFriendCount ?? evt.ride.joinedFriendCount ?? 0,
        joinedFriendUsernames:
          existing?.joinedFriendUsernames ??
          evt.ride.joinedFriendUsernames ??
          [],
      });
    }
  }

  return ridesEntitySelectors.selectAll(state);
}

/**
 * Upserts a single ride into a `RideSummary[]` draft using `createEntityAdapter`,
 * preserving viewer-specific flags (`joinedByMe`, `hostedByFriend`, `joinedFriend*`).
 */
export function upsertNormalizedRideInList(
  currentList: RideSummary[],
  incoming: RideSummary,
  options: {
    viewerRiderId: number | null;
    friendIds: ReadonlySet<number>;
    eventType: string;
    actorRiderId: number | null;
  }
): RideSummary[] {
  const state = ridesEntityAdapter.setAll(
    ridesEntityAdapter.getInitialState(),
    currentList
  );
  const existing = state.entities[incoming.id];

  let nextJoinedByMe = existing?.joinedByMe ?? false;
  if (
    options.eventType === "ride.created" &&
    options.viewerRiderId !== null &&
    incoming.creatorId === options.viewerRiderId
  ) {
    nextJoinedByMe = true;
  } else if (
    options.eventType === "ride.joined" &&
    options.viewerRiderId !== null &&
    options.actorRiderId === options.viewerRiderId
  ) {
    nextJoinedByMe = true;
  } else if (
    options.eventType === "ride.left" &&
    options.viewerRiderId !== null &&
    options.actorRiderId === options.viewerRiderId
  ) {
    nextJoinedByMe = false;
  }

  const nextHostedByFriend =
    existing?.hostedByFriend ?? options.friendIds.has(incoming.creatorId);

  const merged: RideSummary = {
    ...existing,
    ...incoming,
    joinedByMe: nextJoinedByMe,
    hostedByFriend: nextHostedByFriend,
    joinedFriendCount: existing?.joinedFriendCount ?? 0,
    joinedFriendUsernames: existing?.joinedFriendUsernames ?? [],
  };

  const updated = ridesEntityAdapter.upsertOne(state, merged);
  return ridesEntitySelectors.selectAll(updated);
}

/**
 * Applies a server-pushed SSE {@link DomainEventPayload} across all normalized RTK Query caches
 * (`getRides`, `getRideDetail`, `getRiderProfileById`, `getCurrentRider`, `Friends`, `Notifications`).
 */
export function applyServerDomainEventToCache(
  dispatch: AppDispatch,
  getState: () => RootState,
  event: DomainEventPayload
) {
  const rootState = getState();
  const currentRiderRes =
    ridersApi.endpoints.getCurrentRider.select(undefined)(rootState);
  const viewerRiderId = currentRiderRes.data?.id ?? null;

  const friendsRes =
    friendsApi.endpoints.getFriendsOverview.select(undefined)(rootState);
  const friendIds = new Set(
    (friendsRes.data?.friends ?? []).map((f) => f.riderId)
  );

  if (event.eventType.startsWith("ride.")) {
    recentRideEventsBuffer.push({ receivedAtMs: Date.now(), event });
    if (recentRideEventsBuffer.length > MAX_RECENT_RIDE_EVENTS) {
      recentRideEventsBuffer.shift();
    }
  }

  switch (event.eventType) {
    case "ride.deleted": {
      if (event.entityId === null) return;
      const deletedId = event.entityId;
      dispatch(
        ridesApi.util.updateQueryData("getRides", { status: "all" }, (draft) => {
          const state = ridesEntityAdapter.setAll(
            ridesEntityAdapter.getInitialState(),
            draft
          );
          const next = ridesEntitySelectors.selectAll(
            ridesEntityAdapter.removeOne(state, deletedId)
          );
          draft.splice(0, draft.length, ...next);
        })
      );
      dispatch(
        baseApi.util.invalidateTags([{ type: "Rides", id: deletedId }, "Rider"])
      );
      return;
    }

    case "ride.created":
    case "ride.upserted":
    case "ride.joined":
    case "ride.left":
    case "ride.started":
    case "ride.completed": {
      const ride = event.ride;
      if (!ride) return;

      // 1. Canonical normalized patch on `getRides({ status: "all" })` in 0ms
      dispatch(
        ridesApi.util.updateQueryData("getRides", { status: "all" }, (draft) => {
          const next = upsertNormalizedRideInList(draft, ride, {
            viewerRiderId,
            friendIds,
            eventType: event.eventType,
            actorRiderId: event.actorRiderId,
          });
          draft.splice(0, draft.length, ...next);
        })
      );

      // 2. Patch `getRideDetail(ride.id)` summary in 0ms if cached
      dispatch(
        ridesApi.util.updateQueryData("getRideDetail", ride.id, (draft) => {
          draft.ride = {
            ...draft.ride,
            ...ride,
            joinedByMe:
              event.eventType === "ride.joined" &&
              viewerRiderId !== null &&
              event.actorRiderId === viewerRiderId
                ? true
                : event.eventType === "ride.left" &&
                  viewerRiderId !== null &&
                  event.actorRiderId === viewerRiderId
                ? false
                : draft.ride.joinedByMe,
            hostedByFriend: draft.ride.hostedByFriend,
            joinedFriendCount: draft.ride.joinedFriendCount,
            joinedFriendUsernames: draft.ride.joinedFriendUsernames,
          };
        })
      );

      // 3. Patch `getRiderProfileById(ride.creatorId)` rides list in 0ms if cached
      dispatch(
        ridersApi.util.updateQueryData(
          "getRiderProfileById",
          ride.creatorId,
          (draft) => {
            draft.rides = upsertNormalizedRideInList(draft.rides, ride, {
              viewerRiderId,
              friendIds,
              eventType: event.eventType,
              actorRiderId: event.actorRiderId,
            });
          }
        )
      );

      // 4. Targeted invalidation ONLY for active detail views (roster/stops/tallies) or friend-joined counts
      const tags: Array<
        | "Rides"
        | "Rider"
        | "Friends"
        | "FriendSuggestions"
        | { type: "Rides"; id: number }
      > = [{ type: "Rides", id: ride.id }];

      if (
        (event.eventType === "ride.joined" || event.eventType === "ride.left") &&
        event.actorRiderId !== null &&
        friendIds.has(event.actorRiderId)
      ) {
        // A friend joined/left -> refresh `joinedFriendCount` / `joinedFriendUsernames`
        tags.push("Rides");
      }

      if (event.eventType === "ride.completed") {
        tags.push("Rider", "Friends", "FriendSuggestions");
      }

      dispatch(baseApi.util.invalidateTags(tags));
      return;
    }

    case "rider.updated": {
      const updatedRider = event.rider;
      if (!updatedRider) return;

      // Patch host handle/avatar across all normalized rides in 0ms
      dispatch(
        ridesApi.util.updateQueryData("getRides", { status: "all" }, (draft) => {
          for (const r of draft) {
            if (r.creatorId === updatedRider.id) {
              r.hostUsername = updatedRider.username;
              r.hostAvatarUrl = updatedRider.avatarUrl;
            }
          }
        })
      );

      // Patch `getRiderProfileById` in 0ms
      dispatch(
        ridersApi.util.updateQueryData(
          "getRiderProfileById",
          updatedRider.id,
          (draft) => {
            draft.username = updatedRider.username;
            draft.displayName = updatedRider.displayName;
            draft.avatarUrl = updatedRider.avatarUrl;
            draft.bikeModel = updatedRider.bikeModel;
          }
        )
      );

      // If it's the logged-in user (e.g. edited on another device/tab), patch `getCurrentRider`
      if (viewerRiderId === updatedRider.id) {
        dispatch(
          ridersApi.util.updateQueryData(
            "getCurrentRider",
            undefined,
            (draft) => {
              draft.username = updatedRider.username;
              draft.displayName = updatedRider.displayName;
              draft.avatarUrl = updatedRider.avatarUrl;
              draft.bikeModel = updatedRider.bikeModel;
            }
          )
        );
      }
      return;
    }

    case "rider.preferences_updated": {
      dispatch(
        baseApi.util.invalidateTags(["Rider", "FriendSuggestions", "Rides"])
      );
      return;
    }

    case "catalog.updated": {
      dispatch(baseApi.util.invalidateTags(["Preferences"]));
      return;
    }

    case "friendship.updated": {
      const tags: Array<
        | "Friends"
        | "FriendSuggestions"
        | "Rides"
        | { type: "Friends"; id: number }
      > = ["Friends", "FriendSuggestions", "Rides"];
      if (event.actorRiderId !== null) {
        tags.push({ type: "Friends", id: event.actorRiderId });
      }
      if (event.targetRiderId !== null) {
        tags.push({ type: "Friends", id: event.targetRiderId });
      }
      dispatch(baseApi.util.invalidateTags(tags));
      return;
    }

    case "notifications.synced": {
      const tags: Array<"Notifications" | { type: "Rides"; id: number }> = [
        "Notifications",
      ];
      if (event.entityId !== null) {
        tags.push({ type: "Rides", id: event.entityId });
      }
      dispatch(baseApi.util.invalidateTags(tags));
      return;
    }
  }
}
