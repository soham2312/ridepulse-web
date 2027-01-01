import { baseApi } from "@/api/client";
import type {
  CreatePreferenceOptionPayload,
  PreferenceCatalogResponse,
  PreferenceOption,
} from "@/types/preference";

export const preferencesApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getPreferencesCatalog: build.query<PreferenceCatalogResponse, void>({
      query: () => "/api/preferences",
      providesTags: ["Preferences"],
    }),
    createCategoryPreferenceOption: build.mutation<
      PreferenceOption,
      { categoryCode: string; payload: CreatePreferenceOptionPayload }
    >({
      query: ({ categoryCode, payload }) => ({
        url: `/api/preferences/${encodeURIComponent(categoryCode)}/options`,
        method: "POST",
        body: {
          name: payload.name,
          description: payload.description ?? null,
        },
      }),
      async onQueryStarted({ categoryCode }, { dispatch, queryFulfilled }) {
        try {
          const { data: newOption } = await queryFulfilled;
          // Optimistically merge into cached catalog without waiting for a second GET round-trip
          dispatch(
            preferencesApi.util.updateQueryData(
              "getPreferencesCatalog",
              undefined,
              (draft) => {
                const targetCategory = draft.categories.find(
                  (c) => c.code === categoryCode
                );
                if (
                  targetCategory &&
                  !targetCategory.options.some((o) => o.id === newOption.id)
                ) {
                  targetCategory.options.push(newOption);
                }
              }
            )
          );
        } catch {
          // Mutation error handled by caller
        }
      },
    }),
  }),
  overrideExisting: false,
});

export const {
  useGetPreferencesCatalogQuery,
  useCreateCategoryPreferenceOptionMutation,
} = preferencesApi;
