export type RideStatus = "planned" | "active" | "completed" | "cancelled";

export interface RideSummary {
  id: string;
  title: string;
  description: string | null;
  routeSummary: string | null;
  rideStyle: string;
  distanceKm: number | null;
  status: RideStatus | string;
  startTime: string;
  tags: string[];
}

export interface ListRidesParams {
  status?: RideStatus;
  optionCode?: string;
}
