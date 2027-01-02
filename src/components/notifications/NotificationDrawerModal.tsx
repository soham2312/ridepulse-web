"use client";

import { Bell, CheckCheck, Loader2, Radio, X } from "lucide-react";
import { useMemo } from "react";
import {
  useGetNotificationsQuery,
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
} from "@/api/notifications.api";
import { NotificationCard } from "@/components/notifications/NotificationCard";
import { ModalPortal } from "@/components/ui/ModalPortal";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  closeNotificationsDrawer,
  setNotificationFilter,
  type NotificationFilterTab,
} from "@/store/slices/notificationsSlice";
import type { NotificationItem } from "@/types/notification";

export interface NotificationDrawerModalProps {
  onOpenRide: (rideId: number) => void;
}

export function NotificationDrawerModal({
  onOpenRide,
}: NotificationDrawerModalProps) {
  useBodyScrollLock(true);

  const dispatch = useAppDispatch();
  const { activeFilter, sseConnected } = useAppSelector((s) => s.notifications);
  const { data, isLoading } = useGetNotificationsQuery();
  const [markRead] = useMarkNotificationReadMutation();
  const [markAllRead, { isLoading: isMarkingAll }] =
    useMarkAllNotificationsReadMutation();

  const unreadCount = data?.unreadCount ?? 0;
  const pendingActionCount = data?.pendingActionCount ?? 0;
  const items = data?.notifications ?? [];

  const callbackCount = useMemo(
    () => items.filter((n) => n.type === "CALLBACK_REQUESTED").length,
    [items]
  );

  const filteredItems = useMemo(() => {
    if (activeFilter === "pending") {
      return items.filter(
        (n) => n.type === "TRIP_UPDATED" && n.agreementStatus === "PENDING"
      );
    }
    if (activeFilter === "callbacks") {
      return items.filter((n) => n.type === "CALLBACK_REQUESTED");
    }
    return items;
  }, [items, activeFilter]);

  const handleOpenTrip = (item: NotificationItem) => {
    if (!item.isRead) {
      void markRead(item.id);
    }
    dispatch(closeNotificationsDrawer());
    if (item.rideId !== null) {
      onOpenRide(item.rideId);
    }
  };

  const filterTabs: Array<{
    id: NotificationFilterTab;
    label: string;
    count: number;
  }> = [
    { id: "all", label: "All", count: items.length },
    { id: "pending", label: "Action Needed", count: pendingActionCount },
    { id: "callbacks", label: "Callbacks", count: callbackCount },
  ];

  return (
    <ModalPortal>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Trip notifications and change agreements"
        onClick={() => dispatch(closeNotificationsDrawer())}
        className="fixed inset-0 z-[65] flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4 md:p-6"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="rp-safe-pb flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl border border-white/12 bg-[#0f1118] shadow-2xl sm:max-h-[86dvh] sm:max-w-xl sm:rounded-3xl sm:pb-0 lg:max-w-2xl"
        >
          {/* Mobile bottom-sheet grab handle */}
          <div className="flex justify-center pt-2.5 sm:hidden">
            <span className="h-1 w-10 rounded-full bg-white/20" />
          </div>

          {/* Header */}
          <div className="flex shrink-0 items-start justify-between gap-3 border-b border-white/[0.08] px-4 pt-4 pb-3.5 sm:px-6 sm:pt-6 sm:pb-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-base font-bold text-white sm:text-lg">
                  Trip Alerts &amp; Approvals
                </h2>
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold ${
                    sseConnected
                      ? "border-emerald-500/35 bg-emerald-500/15 text-emerald-300"
                      : "border-white/10 bg-white/5 text-slate-400"
                  }`}
                >
                  <Radio className="h-2.5 w-2.5" />
                  {sseConnected ? "Live" : "Syncing"}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-slate-400">
                {pendingActionCount > 0
                  ? `${pendingActionCount} trip change(s) awaiting your confirmation or callback.`
                  : "Instant alerts when a trip you joined or host changes."}
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              {unreadCount > 0 ? (
                <button
                  type="button"
                  disabled={isMarkingAll}
                  onClick={() => void markAllRead()}
                  className="inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] font-semibold text-slate-300 transition hover:bg-white/[0.1] hover:text-white disabled:opacity-50"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Mark all read</span>
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => dispatch(closeNotificationsDrawer())}
                aria-label="Close notifications"
                className="rounded-xl p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Responsive Filter Strip */}
          {items.length > 0 ? (
            <div className="rp-scroll-thin flex shrink-0 items-center gap-1.5 overflow-x-auto border-b border-white/[0.06] px-4 py-2.5 sm:px-6">
              {filterTabs.map((tab) => {
                const isActive = activeFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => dispatch(setNotificationFilter(tab.id))}
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition ${
                      isActive
                        ? "border-orange-400 bg-orange-500/20 text-orange-200"
                        : "border-white/10 bg-white/[0.03] text-slate-400 hover:text-white"
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span className="rounded-full bg-white/10 px-1.5 py-0.5 font-mono text-[10px]">
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : null}

          {/* Scrollable Feed */}
          <div className="rp-scroll-thin min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6 sm:py-5">
            {isLoading ? (
              <div className="flex items-center justify-center py-14">
                <Loader2 className="h-6 w-6 animate-spin text-orange-400" />
              </div>
            ) : filteredItems.length === 0 ? (
              <div className="rounded-2xl border border-white/[0.07] bg-[#0a0c12] px-5 py-10 text-center">
                <Bell className="mx-auto h-7 w-7 text-slate-500" />
                <p className="mt-2.5 text-sm font-semibold text-white">
                  {items.length === 0
                    ? "You're all caught up"
                    : "No notifications in this filter"}
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  {items.length === 0
                    ? "Whenever a host updates a trip you joined—or a rider requests a callback on your trip—it will appear here live."
                    : "Switch tabs above to view other trip alerts."}
                </p>
              </div>
            ) : (
              filteredItems.map((item) => (
                <NotificationCard
                  key={item.id}
                  item={item}
                  onOpenTrip={handleOpenTrip}
                />
              ))
            )}
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}
