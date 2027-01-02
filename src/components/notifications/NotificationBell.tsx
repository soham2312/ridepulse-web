"use client";

import { Bell } from "lucide-react";
import { useGetNotificationsQuery } from "@/api/notifications.api";
import { NotificationDrawerModal } from "@/components/notifications/NotificationDrawerModal";
import { useAuthSession } from "@/hooks/useAuthSession";
import { useNotificationStream } from "@/hooks/useNotificationStream";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { openNotificationsDrawer } from "@/store/slices/notificationsSlice";

export interface NotificationBellProps {
  onOpenRide: (rideId: number) => void;
}

export function NotificationBell({ onOpenRide }: NotificationBellProps) {
  const dispatch = useAppDispatch();
  const { token } = useAuthSession();
  const isDrawerOpen = useAppSelector((s) => s.notifications.isDrawerOpen);

  const { data } = useGetNotificationsQuery(undefined, {
    skip: !token,
  });
  const { isConnected } = useNotificationStream(token, Boolean(token));

  const unreadCount = data?.unreadCount ?? 0;
  const pendingActionCount = data?.pendingActionCount ?? 0;
  const badgeCount = pendingActionCount > 0 ? pendingActionCount : unreadCount;

  return (
    <>
      <button
        type="button"
        onClick={() => dispatch(openNotificationsDrawer())}
        aria-label="Trip notifications"
        title={
          pendingActionCount > 0
            ? `${pendingActionCount} trip update(s) awaiting your confirmation`
            : "Trip notifications"
        }
        className="relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/10 bg-[#11131a] text-slate-200 transition hover:border-orange-400/50 hover:bg-[#171a24] hover:text-white sm:h-10 sm:w-10"
      >
        <Bell className="h-4 w-4" />
        {badgeCount > 0 ? (
          <span
            className={`absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 font-mono text-[10px] font-bold ${
              pendingActionCount > 0
                ? "bg-orange-500 text-zinc-950 shadow shadow-orange-500/40"
                : "bg-emerald-500 text-zinc-950"
            }`}
          >
            {badgeCount > 99 ? "99+" : badgeCount}
          </span>
        ) : isConnected ? (
          <span
            className="absolute right-0.5 bottom-0.5 h-2 w-2 rounded-full bg-emerald-400 ring-2 ring-[#07080c]"
            title="Live SSE notifications connected"
          />
        ) : null}
      </button>

      {isDrawerOpen ? <NotificationDrawerModal onOpenRide={onOpenRide} /> : null}
    </>
  );
}
