"use client";

import { useEffect, useState } from "react";
import { baseApi } from "@/api/client";
import { notificationsApi } from "@/api/notifications.api";
import { ENV } from "@/config/env";
import { extractSseEventsFromBuffer } from "@/lib/sseParser";
import { useAppDispatch } from "@/store/hooks";
import { setFlashMessage } from "@/store/slices/authSlice";
import type { NotificationItem } from "@/types/notification";

/**
 * Maintains an authenticated Server-Sent Events (SSE) stream to `/api/notifications/stream`
 * using `Authorization: Bearer <jwt>` (keeping tokens out of URLs).
 * - Instantly merges incoming `notification` events into RTK Query cache.
 * - Revalidates affected `Rides` cache entries when a trip changes or a rider responds.
 * - Automatically reconnects with backoff on transient disconnects.
 */
export function useNotificationStream(token: string | null, enabled: boolean) {
  const dispatch = useAppDispatch();
  const [isConnected, setIsConnected] = useState<boolean>(false);

  useEffect(() => {
    if (!enabled || !token) {
      setIsConnected(false);
      return;
    }

    let isCancelled = false;
    let currentAbort: AbortController | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let attempt = 0;

    const connect = async () => {
      if (isCancelled) return;

      const controller = new AbortController();
      currentAbort = controller;

      try {
        const res = await fetch(`${ENV.API_BASE_URL}/api/notifications/stream`, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "text/event-stream",
            "Cache-Control": "no-cache",
          },
          signal: controller.signal,
        });

        if (!res.ok || !res.body) {
          throw new Error(`SSE stream HTTP ${res.status}`);
        }

        attempt = 0;
        setIsConnected(true);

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
            if (evt.event === "notification") {
              try {
                const incoming = JSON.parse(evt.data) as NotificationItem;
                dispatch(
                  notificationsApi.util.updateQueryData(
                    "getNotifications",
                    undefined,
                    (draft) => {
                      const exists = draft.notifications.some(
                        (n) => n.id === incoming.id
                      );
                      if (!exists) {
                        draft.notifications.unshift(incoming);
                        if (!incoming.isRead) {
                          draft.unreadCount += 1;
                        }
                        if (incoming.agreementStatus === "PENDING") {
                          draft.pendingActionCount += 1;
                        }
                      }
                    }
                  )
                );

                dispatch(
                  baseApi.util.invalidateTags([
                    "Rides",
                    { type: "Rides", id: incoming.rideId },
                  ])
                );

                dispatch(
                  setFlashMessage({
                    kind:
                      incoming.type === "CALLBACK_REQUESTED"
                        ? "info"
                        : "info",
                    text:
                      incoming.type === "CALLBACK_REQUESTED"
                        ? `${incoming.title} — @${incoming.actorUsername} requested a callback.`
                        : `${incoming.title} — open the notification bell to agree or request a callback.`,
                  })
                );
              } catch {
                // Ignore malformed payload
              }
            } else if (evt.event === "ride_tally_updated") {
              try {
                const payload = JSON.parse(evt.data) as { rideId?: number };
                if (payload.rideId) {
                  dispatch(
                    baseApi.util.invalidateTags([
                      { type: "Rides", id: payload.rideId },
                    ])
                  );
                }
              } catch {
                // Ignore malformed tally payload
              }
            }
          }
        }
      } catch {
        // Stream ended or failed; schedule reconnect if still active
      } finally {
        if (!isCancelled) {
          setIsConnected(false);
          const delayMs = Math.min(15000, 2000 * Math.pow(2, attempt));
          attempt += 1;
          reconnectTimer = setTimeout(() => {
            void connect();
          }, delayMs);
        }
      }
    };

    void connect();

    return () => {
      isCancelled = true;
      setIsConnected(false);
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (currentAbort) currentAbort.abort();
    };
  }, [token, enabled, dispatch]);

  return { isConnected };
}
