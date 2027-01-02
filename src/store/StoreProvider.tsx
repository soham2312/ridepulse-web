"use client";

import { setupListeners } from "@reduxjs/toolkit/query";
import { useEffect, useRef, type ReactNode } from "react";
import { Provider } from "react-redux";
import { healthApi } from "@/api/health.api";
import { preferencesApi } from "@/api/preferences.api";
import { ridesApi } from "@/api/rides.api";
import { subscribeCrossTabSync } from "@/lib/crossTabSync";
import { hydrateAuthFromStorage } from "@/store/slices/authSlice";
import { makeStore, type AppStore } from "@/store/store";

export function StoreProvider({ children }: { children: ReactNode }) {
  const storeRef = useRef<AppStore | null>(null);
  if (!storeRef.current) {
    storeRef.current = makeStore();
  }

  useEffect(() => {
    const store = storeRef.current;
    if (!store) return;

    // 1. Enable RTK Query refetchOnFocus / refetchOnReconnect listeners and cross-tab sync
    const teardownListeners = setupListeners(store.dispatch);
    const teardownCrossTab = subscribeCrossTabSync(store.dispatch);

    // 2. Hydrate persisted JWT & any in-progress onboarding draft
    store.dispatch(hydrateAuthFromStorage());

    // 3. Latency optimization: silently warm up the Render container and prefetch
    //    catalog + all rides in parallel so Home, Login, Onboarding & Profile load in 0ms.
    store.dispatch(healthApi.endpoints.getBackendHealth.initiate(undefined));
    store.dispatch(
      preferencesApi.endpoints.getPreferencesCatalog.initiate(undefined)
    );
    store.dispatch(
      ridesApi.endpoints.getRides.initiate({ status: "all" })
    );

    return () => {
      teardownListeners();
      teardownCrossTab();
    };
  }, []);

  return <Provider store={storeRef.current}>{children}</Provider>;
}
