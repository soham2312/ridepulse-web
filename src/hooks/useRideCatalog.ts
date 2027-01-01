"use client";

import { useCallback, useEffect, useState } from "react";
import { fetchPreferencesCatalog } from "@/api/preferences.api";
import { fetchRides } from "@/api/rides.api";
import type { PreferenceCategory } from "@/types/preference";
import type { RideSummary } from "@/types/ride";

export interface UseRideCatalogResult {
  categories: PreferenceCategory[];
  rides: RideSummary[];
  activeFilterCode: string;
  isLoadingCatalog: boolean;
  isLoadingRides: boolean;
  catalogError: string | null;
  toggleFilter: (optionCode: string) => Promise<void>;
  clearFilter: () => Promise<void>;
  reloadCatalog: () => Promise<void>;
}

export function useRideCatalog(): UseRideCatalogResult {
  const [categories, setCategories] = useState<PreferenceCategory[]>([]);
  const [rides, setRides] = useState<RideSummary[]>([]);
  const [activeFilterCode, setActiveFilterCode] = useState<string>("");
  const [isLoadingCatalog, setIsLoadingCatalog] = useState<boolean>(true);
  const [isLoadingRides, setIsLoadingRides] = useState<boolean>(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    Promise.all([
      fetchPreferencesCatalog(controller.signal),
      fetchRides({ status: "completed" }, controller.signal),
    ])
      .then(([catalogData, ridesData]) => {
        setCategories(catalogData.categories);
        setRides(ridesData);
        setCatalogError(null);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setCatalogError(
          err instanceof Error ? err.message : "Failed to load preferences and rides"
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoadingCatalog(false);
          setIsLoadingRides(false);
        }
      });

    return () => controller.abort();
  }, []);

  const loadRidesForFilter = useCallback(async (nextFilterCode: string) => {
    setActiveFilterCode(nextFilterCode);
    setIsLoadingRides(true);
    try {
      const ridesData = await fetchRides({
        status: "completed",
        optionCode: nextFilterCode || undefined,
      });
      setRides(ridesData);
      setCatalogError(null);
    } catch (err) {
      setCatalogError(err instanceof Error ? err.message : "Failed to filter rides");
    } finally {
      setIsLoadingRides(false);
    }
  }, []);

  const toggleFilter = useCallback(
    async (optionCode: string) => {
      const nextCode = activeFilterCode === optionCode ? "" : optionCode;
      await loadRidesForFilter(nextCode);
    },
    [activeFilterCode, loadRidesForFilter]
  );

  const clearFilter = useCallback(async () => {
    await loadRidesForFilter("");
  }, [loadRidesForFilter]);

  const reloadCatalog = useCallback(async () => {
    setIsLoadingCatalog(true);
    try {
      const [catalogData, ridesData] = await Promise.all([
        fetchPreferencesCatalog(),
        fetchRides({
          status: "completed",
          optionCode: activeFilterCode || undefined,
        }),
      ]);
      setCategories(catalogData.categories);
      setRides(ridesData);
      setCatalogError(null);
    } catch (err) {
      setCatalogError(err instanceof Error ? err.message : "Failed to refresh catalog");
    } finally {
      setIsLoadingCatalog(false);
    }
  }, [activeFilterCode]);

  return {
    categories,
    rides,
    activeFilterCode,
    isLoadingCatalog,
    isLoadingRides,
    catalogError,
    toggleFilter,
    clearFilter,
    reloadCatalog,
  };
}
