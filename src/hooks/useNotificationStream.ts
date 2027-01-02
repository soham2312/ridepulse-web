"use client";

import { useEffect } from "react";
import { baseApi } from "@/api/client";
import { notificationsApi } from "@/api/notifications.api";
import { ENV } from "@/config/env";
import { extractSseEventsFromBuffer } from "@/lib/sseParser";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { setFlashMessage } from "@/store/slices/authSlice";
import { setSseConnected } from "@/store/slices/notificationsSlice";
import type { NotificationItem } from "@/types/notification";

/**
 * Maintains an authenticated Server-Sent Events (SSE) stream to `/api/notifications/stream`
 * using `Authorization: Bearer <jwt>` (keeping tokens out of URLs).
 * - Syncs live connection status into Redux (`notifications.sseConnected`).
 * - Merges incoming `notification` events into RTK Query cache in 0ms.
 * - Revalidates affected `Rides` cache entries when a trip changes or a rider responds.
 */
export function useNotificationStream(token: string | null, enabled: boolean) {
  const dispatch = useAppDispatch();
  const isConnected = useAppSelector((s) => s.notifications.sseConnected);

  useEffect(() => {
    if (!enabled || !token) {
      dispatch(setSseConnected(false));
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
        dispatch(setSseConnected(true));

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

                const tagsToInvalidate: Array<
                  | "Rides"
                  | "Friends"
                  | "FriendSuggestions"
                  | "Rider"
                  | { type: "Rides"; id: number }
                  | { type: "Friends"; id: number }
                > = ["Rides"];
                if (incoming.rideId !== null) {
                  tagsToInvalidate.push({ type: "Rides", id: incoming.rideId });
                }
                if (
                  incoming.type === "FRIEND_REQUEST_RECEIVED" ||
                  incoming.type === "FRIEND_REQUEST_ACCEPTED"
                ) {
                  tagsToInvalidate.push(
                    "Friends",
                    { type: "Friends", id: incoming.actorRiderId },
                    "FriendSuggestions"
                  );
                }
                if (incoming.type === "TRIP_COMPLETED") {
                  tagsToInvalidate.push("Rider", "Friends", "FriendSuggestions");
                }
                dispatch(baseApi.util.invalidateTags(tagsToInvalidate));

                dispatch(
                  setFlashMessage({
                    kind: "info",
                    text:
                      incoming.type === "CALLBACK_REQUESTED"
                        ? `${incoming.title} — @${incoming.actorUsername} requested a callback.`
                        : incoming.type === "FRIEND_REQUEST_RECEIVED"
                        ? `@${incoming.actorUsername} sent you a friend request!`
                        : incoming.type === "FRIEND_REQUEST_ACCEPTED"
                        ? `@${incoming.actorUsername} accepted your friend request!`
                        : incoming.type === "TRIP_INVITE"
                        ? `@${incoming.actorUsername} invited you to join "${incoming.rideTitle ?? "a trip"}".`
                        : incoming.type === "TRIP_STARTED" ||
                          incoming.type === "TRIP_COMPLETED" ||
                          incoming.type === "RIDER_JOINED" ||
                          incoming.type === "RIDER_LEFT"
                        ? incoming.message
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
          dispatch(setSseConnected(false));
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
      dispatch(setSseConnected(false));
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (currentAbort) currentAbort.abort();
    };
  }, [token, enabled, dispatch]);

  return { isConnected };
}
