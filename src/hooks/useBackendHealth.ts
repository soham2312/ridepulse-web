"use client";

import { useCallback, useEffect, useState } from "react";
import { fetchBackendHealth } from "@/api/health.api";
import type { HealthResponse } from "@/types/health";

export interface UseBackendHealthResult {
  health: HealthResponse | null;
  isChecking: boolean;
  error: string | null;
  refreshHealth: () => Promise<void>;
}

export function useBackendHealth(): UseBackendHealthResult {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [isChecking, setIsChecking] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const refreshHealth = useCallback(async () => {
    setIsChecking(true);
    setError(null);
    try {
      const data = await fetchBackendHealth();
      setHealth(data);
    } catch (err) {
      setHealth(null);
      setError(err instanceof Error ? err.message : "Backend unreachable");
    } finally {
      setIsChecking(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    fetchBackendHealth(controller.signal)
      .then((data) => {
        setHealth(data);
        setError(null);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setHealth(null);
        setError(err instanceof Error ? err.message : "Backend unreachable");
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsChecking(false);
        }
      });

    return () => controller.abort();
  }, []);

  return { health, isChecking, error, refreshHealth };
}
