import type { RideSummary } from "@/types/ride";

export type DomainEventType =
  | "ride.created"
  | "ride.upserted"
  | "ride.deleted"
  | "ride.joined"
  | "ride.left"
  | "ride.started"
  | "ride.completed"
  | "rider.updated"
  | "rider.preferences_updated"
  | "catalog.updated"
  | "friendship.updated"
  | "notifications.synced";

export interface RiderEventSummary {
  id: number;
  username: string;
  displayName: string | null;
  avatarUrl: string | null;
  bikeModel: string | null;
  onboardingCompleted: boolean;
  createdAt: string | null;
}

export interface DomainEventPayload {
  eventId: string;
  eventType: DomainEventType | string;
  entityId: number | null;
  actorRiderId: number | null;
  targetRiderId: number | null;
  ride: RideSummary | null;
  rider: RiderEventSummary | null;
  occurredAt: string;
}
