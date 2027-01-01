import { baseApi } from "@/api/client";
import type { ListRidesParams, RideSummary } from "@/types/ride";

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
        return `/api/rides?${searchParams.toString()}`;
      },
      providesTags: ["Rides"],
    }),
  }),
  overrideExisting: false,
});

export const { useGetRidesQuery } = ridesApi;
