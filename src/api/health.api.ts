import { apiRequest } from "@/api/client";
import type { HealthResponse } from "@/types/health";

export function fetchBackendHealth(signal?: AbortSignal): Promise<HealthResponse> {
  return apiRequest<HealthResponse>("/api/health", {
    method: "GET",
    signal,
  });
}
