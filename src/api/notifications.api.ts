import { baseApi } from "@/api/client";
import type {
  NotificationFeedResponse,
  NotificationItem,
  RespondNotificationPayload,
} from "@/types/notification";

export const notificationsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getNotifications: build.query<NotificationFeedResponse, void>({
      query: () => "/api/notifications",
      providesTags: ["Notifications"],
    }),
    respondToNotification: build.mutation<
      NotificationItem,
      RespondNotificationPayload
    >({
      query: ({ notificationId, action, callbackPhone, callbackNote }) => ({
        url: `/api/notifications/${notificationId}/respond`,
        method: "POST",
        body: {
          action,
          callbackPhone: callbackPhone || null,
          callbackNote: callbackNote || null,
        },
      }),
      invalidatesTags: (_res, _err, arg) => [
        { type: "Rides", id: arg.rideId },
      ],
      async onQueryStarted(arg, { dispatch, queryFulfilled }) {
        try {
          const { data: updated } = await queryFulfilled;
          dispatch(
            notificationsApi.util.updateQueryData(
              "getNotifications",
              undefined,
              (draft) => {
                const idx = draft.notifications.findIndex(
                  (n) => n.id === arg.notificationId
                );
                if (idx !== -1) {
                  const prev = draft.notifications[idx];
                  if (prev) {
                    if (!prev.isRead && updated.isRead) {
                      draft.unreadCount = Math.max(0, draft.unreadCount - 1);
                    }
                    if (
                      prev.agreementStatus === "PENDING" &&
                      updated.agreementStatus !== "PENDING"
                    ) {
                      draft.pendingActionCount = Math.max(
                        0,
                        draft.pendingActionCount - 1
                      );
                    }
                    draft.notifications[idx] = updated;
                  }
                }
              }
            )
          );
        } catch {
          // Handled by caller
        }
      },
    }),
    markNotificationRead: build.mutation<NotificationItem, number>({
      query: (notificationId) => ({
        url: `/api/notifications/${notificationId}/read`,
        method: "POST",
      }),
      async onQueryStarted(notificationId, { dispatch, queryFulfilled }) {
        try {
          const { data: updated } = await queryFulfilled;
          dispatch(
            notificationsApi.util.updateQueryData(
              "getNotifications",
              undefined,
              (draft) => {
                const idx = draft.notifications.findIndex(
                  (n) => n.id === notificationId
                );
                if (idx !== -1) {
                  const existing = draft.notifications[idx];
                  if (existing && !existing.isRead && updated.isRead) {
                    draft.unreadCount = Math.max(0, draft.unreadCount - 1);
                  }
                  draft.notifications[idx] = updated;
                }
              }
            )
          );
        } catch {
          // Handled by caller
        }
      },
    }),
    markAllNotificationsRead: build.mutation<{ markedRead: number }, void>({
      query: () => ({
        url: "/api/notifications/read-all",
        method: "POST",
      }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
          dispatch(
            notificationsApi.util.updateQueryData(
              "getNotifications",
              undefined,
              (draft) => {
                draft.unreadCount = 0;
                for (const item of draft.notifications) {
                  item.isRead = true;
                }
              }
            )
          );
        } catch {
          // Handled by caller
        }
      },
    }),
  }),
  overrideExisting: false,
});

export const {
  useGetNotificationsQuery,
  useRespondToNotificationMutation,
  useMarkNotificationReadMutation,
  useMarkAllNotificationsReadMutation,
} = notificationsApi;
