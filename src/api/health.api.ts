import { baseApi } from "@/api/client";
import type { HealthResponse } from "@/types/health";

export const healthApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getBackendHealth: build.query<HealthResponse, void>({
      query: () => "/api/health",
      providesTags: ["Health"],
    }),
  }),
  overrideExisting: false,
});

export const { useGetBackendHealthQuery } = healthApi;
