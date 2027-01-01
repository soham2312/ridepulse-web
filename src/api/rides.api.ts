import { apiRequest } from "@/api/client";
import type { ListRidesParams, RideSummary } from "@/types/ride";

export function fetchRides(
  params: ListRidesParams = {},
  signal?: AbortSignal
): Promise<RideSummary[]> {
  const searchParams = new URLSearchParams({
    status: params.status ?? "completed",
  });

  if (params.optionCode) {
    searchParams.set("optionCode", params.optionCode);
  }

  return apiRequest<RideSummary[]>(`/api/rides?${searchParams.toString()}`, {
    method: "GET",
    signal,
  });
}
