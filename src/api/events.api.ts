import { baseApi } from "@/api/client";
import { ENV } from "@/config/env";
import { applyServerDomainEventToCache } from "@/lib/normalizedEntitySync";
import { extractSseEventsFromBuffer } from "@/lib/sseParser";
import type { AppDispatch, RootState } from "@/store/store";
import type { DomainEventPayload } from "@/types/event";

export interface DomainStreamStatus {
  connected: boolean;
  lastEventId: string | null;
}

/**
 * Official RTK Query `onCacheEntryAdded` Streaming Updates endpoint.
 * Maintains a single real-time SSE subscription to `/api/events/stream`
 * (anonymous for guests, `Authorization: Bearer <jwt>` for signed-in riders)
 * and applies committed server domain events directly into the normalized RTK Query cache.
 */
export const eventsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    streamDomainEvents: build.query<DomainStreamStatus, string | null>({
      queryFn: () => ({
        data: { connected: false, lastEventId: null },
      }),
      keepUnusedDataFor: 0,
      async onCacheEntryAdded(
        token,
        { updateCachedData, cacheDataLoaded, cacheEntryRemoved, dispatch, getState }
      ) {
        let isCancelled = false;
        const abortRef: { current: AbortController | null } = { current: null };
        let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
        let attempt = 0;

        try {
          await cacheDataLoaded;

          const connect = async () => {
            if (isCancelled) return;
            const controller = new AbortController();
            abortRef.current = controller;

            try {
              const headers: Record<string, string> = {
                Accept: "text/event-stream",
                "Cache-Control": "no-cache",
              };
              if (token) {
                headers.Authorization = `Bearer ${token}`;
              }

              const res = await fetch(`${ENV.API_BASE_URL}/api/events/stream`, {
                method: "GET",
                headers,
                signal: controller.signal,
              });

              if (!res.ok || !res.body) {
                throw new Error(`Domain SSE HTTP ${res.status}`);
              }

              attempt = 0;
              updateCachedData((draft) => {
                draft.connected = true;
              });

              const reader = res.body.getReader();
              const decoder = new TextDecoder("utf-8");
              let buffer = "";

              while (!isCancelled) {
                const { value, done } = await reader.read();
                if (done) break;

                buffer += decoder.decode(value, { stream: true });
                const { events, remainder } = extractSseEventsFromBuffer(buffer);
                buffer = remainder;

                for (const evt of events) {
                  if (evt.event === "domain_event") {
                    try {
                      const payload = JSON.parse(evt.data) as DomainEventPayload;
                      updateCachedData((draft) => {
                        draft.lastEventId = payload.eventId;
                      });
                      applyServerDomainEventToCache(
                        dispatch as AppDispatch,
                        getState as () => RootState,
                        payload
                      );
                    } catch {
                      // Ignore malformed event frame
                    }
                  }
                }
              }
            } catch {
              // Reconnect below unless cancelled
            } finally {
              if (!isCancelled) {
                updateCachedData((draft) => {
                  draft.connected = false;
                });
                const backoffMs = Math.min(30_000, 1_500 * 2 ** attempt);
                attempt = Math.min(attempt + 1, 5);
                reconnectTimer = setTimeout(() => {
                  void connect();
                }, backoffMs);
              }
            }
          };

          void connect();
        } catch {
          // Cache entry torn down before initial load
        }

        await cacheEntryRemoved;
        isCancelled = true;
        if (reconnectTimer) {
          clearTimeout(reconnectTimer);
        }
        abortRef.current?.abort();
      },
    }),
  }),
  overrideExisting: false,
});

export const { useStreamDomainEventsQuery } = eventsApi;
