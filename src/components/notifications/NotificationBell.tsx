"use client";

import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Check,
  CheckCheck,
  CheckCircle2,
  Loader2,
  Phone,
  PhoneCall,
  Radio,
  X,
} from "lucide-react";
import { useState } from "react";
import { extractApiErrorMessage } from "@/api/client";
import {
  useGetNotificationsQuery,
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
  useRespondToNotificationMutation,
} from "@/api/notifications.api";
import { ModalPortal } from "@/components/ui/ModalPortal";
import { useAuthSession } from "@/hooks/useAuthSession";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import { useNotificationStream } from "@/hooks/useNotificationStream";
import type { FieldChange, NotificationItem } from "@/types/notification";

export interface NotificationBellProps {
  onOpenRide: (rideId: number) => void;
}

function formatChangeValue(change: FieldChange, raw: string | null): string {
  if (!raw) return "Unset";
  if (change.field === "startTime") {
    const parsed = new Date(raw);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toLocaleString([], {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    }
  }
  return raw;
}

export function NotificationBell({ onOpenRide }: NotificationBellProps) {
  const { token, notify } = useAuthSession();
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [activeCallbackId, setActiveCallbackId] = useState<number | null>(null);
  const [callbackPhone, setCallbackPhone] = useState<string>("");
  const [callbackNote, setCallbackNote] = useState<string>("");

  useBodyScrollLock(isOpen);

  const { data, isLoading } = useGetNotificationsQuery(undefined, {
    skip: !token,
  });
  const { isConnected } = useNotificationStream(token, Boolean(token));

  const [respondToNotification, { isLoading: isResponding }] =
    useRespondToNotificationMutation();
  const [markRead] = useMarkNotificationReadMutation();
  const [markAllRead, { isLoading: isMarkingAll }] =
    useMarkAllNotificationsReadMutation();

  const unreadCount = data?.unreadCount ?? 0;
  const pendingActionCount = data?.pendingActionCount ?? 0;
  const items = data?.notifications ?? [];
  const badgeCount = pendingActionCount > 0 ? pendingActionCount : unreadCount;

  const handleAgree = async (item: NotificationItem) => {
    try {
      await respondToNotification({
        notificationId: item.id,
        rideId: item.rideId,
        action: "AGREE",
      }).unwrap();
      if (activeCallbackId === item.id) {
        setActiveCallbackId(null);
      }
      notify({
        kind: "success",
        text: `Confirmed agreement to updated trip "${item.rideTitle}".`,
      });
    } catch (err) {
      notify({
        kind: "error",
        text: extractApiErrorMessage(err, "Could not submit your response."),
      });
    }
  };

  const handleRequestCallback = async (item: NotificationItem) => {
    try {
      await respondToNotification({
        notificationId: item.id,
        rideId: item.rideId,
        action: "REQUEST_CALLBACK",
        callbackPhone: callbackPhone.trim() || null,
        callbackNote: callbackNote.trim() || null,
      }).unwrap();
      setActiveCallbackId(null);
      setCallbackPhone("");
      setCallbackNote("");
      notify({
        kind: "info",
        text: `Callback request sent to @${item.actorUsername}.`,
      });
    } catch (err) {
      notify({
        kind: "error",
        text: extractApiErrorMessage(err, "Could not request callback."),
      });
    }
  };

  const handleOpenTrip = (item: NotificationItem) => {
    if (!item.isRead) {
      void markRead(item.id);
    }
    setIsOpen(false);
    onOpenRide(item.rideId);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label="Trip notifications"
        title={
          pendingActionCount > 0
            ? `${pendingActionCount} trip update(s) awaiting your confirmation`
            : "Trip notifications"
        }
        className="relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-[#11131a] text-slate-200 transition hover:border-orange-400/50 hover:bg-[#171a24] hover:text-white"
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

      {isOpen ? (
        <ModalPortal>
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Trip notifications and change agreements"
            onClick={() => setIsOpen(false)}
            className="fixed inset-0 z-[65] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm sm:p-6"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="flex max-h-[86vh] w-full max-w-xl flex-col overflow-hidden rounded-3xl border border-white/12 bg-[#0f1118] shadow-2xl"
            >
              {/* Header */}
              <div className="flex shrink-0 items-start justify-between gap-4 border-b border-white/[0.08] px-6 pt-6 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-display text-lg font-bold text-white">
                      Trip Alerts &amp; Change Approvals
                    </h2>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold ${
                        isConnected
                          ? "border-emerald-500/35 bg-emerald-500/15 text-emerald-300"
                          : "border-white/10 bg-white/5 text-slate-400"
                      }`}
                    >
                      <Radio className="h-2.5 w-2.5" />
                      {isConnected ? "Live" : "Syncing"}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-400">
                    {pendingActionCount > 0
                      ? `${pendingActionCount} trip change(s) awaiting your agreement or callback request.`
                      : "Instant alerts when a trip you joined or host changes."}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {unreadCount > 0 ? (
                    <button
                      type="button"
                      disabled={isMarkingAll}
                      onClick={() => void markAllRead()}
                      className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-[11px] font-semibold text-slate-300 transition hover:bg-white/[0.1] hover:text-white disabled:opacity-50"
                    >
                      <CheckCheck className="h-3.5 w-3.5" />
                      <span>Mark all read</span>
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    aria-label="Close notifications"
                    className="rounded-xl p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
              </div>

              {/* Scrollable Feed */}
              <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-6 py-5">
                {isLoading ? (
                  <div className="flex items-center justify-center py-14">
                    <Loader2 className="h-6 w-6 animate-spin text-orange-400" />
                  </div>
                ) : items.length === 0 ? (
                  <div className="rounded-2xl border border-white/[0.07] bg-[#0a0c12] px-5 py-10 text-center">
                    <Bell className="mx-auto h-7 w-7 text-slate-500" />
                    <p className="mt-2.5 text-sm font-semibold text-white">
                      You&apos;re all caught up
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      Whenever a host updates a trip you joined—or a rider requests a
                      callback on your trip—it will appear here live.
                    </p>
                  </div>
                ) : (
                  items.map((item) => {
                    const isCallbackFormOpen = activeCallbackId === item.id;
                    const isPendingAgreement =
                      item.type === "TRIP_UPDATED" &&
                      item.agreementStatus === "PENDING";

                    return (
                      <div
                        key={item.id}
                        className={`space-y-3 rounded-2xl border p-4 transition ${
                          isPendingAgreement
                            ? "border-orange-500/40 bg-[#121521]"
                            : !item.isRead
                            ? "border-white/15 bg-[#11141e]"
                            : "border-white/[0.07] bg-[#0a0c12]"
                        }`}
                      >
                        {/* Top Meta Row */}
                        <div className="flex items-start justify-between gap-3">
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${
                                  item.type === "CALLBACK_REQUESTED"
                                    ? "border-amber-500/40 bg-amber-500/15 text-amber-300"
                                    : item.type === "TRIP_CANCELLED"
                                    ? "border-rose-500/40 bg-rose-500/15 text-rose-300"
                                    : "border-orange-500/40 bg-orange-500/15 text-orange-300"
                                }`}
                              >
                                {item.type === "CALLBACK_REQUESTED"
                                  ? "Callback Requested"
                                  : item.type === "TRIP_CANCELLED"
                                  ? "Trip Cancelled"
                                  : "Trip Change"}
                              </span>
                              <span className="font-mono text-[11px] text-slate-400">
                                {new Date(item.createdAt).toLocaleString([], {
                                  month: "short",
                                  day: "numeric",
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}
                              </span>
                            </div>
                            <h3 className="text-sm font-bold text-white">
                              {item.title}
                            </h3>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleOpenTrip(item)}
                            className="shrink-0 rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] font-semibold text-slate-200 transition hover:border-orange-400/50 hover:text-orange-300"
                          >
                            View Trip
                          </button>
                        </div>

                        <p className="text-xs leading-relaxed text-slate-300">
                          {item.message}
                        </p>

                        {/* Structured Field Diffs */}
                        {item.changes && item.changes.length > 0 ? (
                          <div className="space-y-1.5 rounded-xl border border-white/[0.07] bg-[#090b10] p-3">
                            {item.changes.map((chg, idx) => (
                              <div
                                key={`${chg.field}-${idx}`}
                                className="flex flex-wrap items-center gap-1.5 font-mono text-[11px]"
                              >
                                <span className="font-semibold text-slate-300">
                                  {chg.label}:
                                </span>
                                <span className="text-rose-300 line-through">
                                  {formatChangeValue(chg, chg.oldValue)}
                                </span>
                                <ArrowRight className="h-3 w-3 text-slate-500" />
                                <span className="font-semibold text-emerald-300">
                                  {formatChangeValue(chg, chg.newValue)}
                                </span>
                              </div>
                            ))}
                          </div>
                        ) : null}

                        {/* Host Note Callout */}
                        {item.hostNote ? (
                          <div className="rounded-xl border border-orange-500/25 bg-orange-500/10 px-3 py-2 text-xs text-orange-200">
                            <span className="font-semibold">Host Note:</span>{" "}
                            &ldquo;{item.hostNote}&rdquo;
                          </div>
                        ) : null}

                        {/* Host View: Rider Callback Details */}
                        {item.type === "CALLBACK_REQUESTED" ? (
                          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2.5">
                            <div className="space-y-0.5 text-xs">
                              <div className="font-semibold text-amber-200">
                                @{item.actorUsername} requested a call back
                              </div>
                              {item.callbackNote ? (
                                <div className="text-slate-300">
                                  &ldquo;{item.callbackNote}&rdquo;
                                </div>
                              ) : null}
                            </div>
                            {item.callbackPhone ? (
                              <a
                                href={`tel:${item.callbackPhone}`}
                                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3 py-1.5 text-xs font-bold text-zinc-950 transition hover:brightness-110"
                              >
                                <PhoneCall className="h-3.5 w-3.5" />
                                <span>Call {item.callbackPhone}</span>
                              </a>
                            ) : null}
                          </div>
                        ) : null}

                        {/* Rider View: Agree / Request Callback Controls */}
                        {item.type === "TRIP_UPDATED" ? (
                          <div className="space-y-2.5 pt-1">
                            <div className="flex flex-wrap items-center gap-2">
                              {item.agreementStatus === "AGREED" ? (
                                <span className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-300">
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  <span>Agreed to Changes</span>
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  disabled={isResponding}
                                  onClick={() => void handleAgree(item)}
                                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-3.5 py-1.5 text-xs font-bold text-zinc-950 shadow shadow-emerald-500/20 transition hover:brightness-110 disabled:opacity-50"
                                >
                                  <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                                  <span>Agree to Changes</span>
                                </button>
                              )}

                              {item.agreementStatus === "CALLBACK_REQUESTED" ? (
                                <span className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/35 bg-amber-500/15 px-3 py-1.5 text-xs font-bold text-amber-300">
                                  <AlertTriangle className="h-3.5 w-3.5" />
                                  <span>Callback Requested</span>
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveCallbackId(
                                      isCallbackFormOpen ? null : item.id
                                    );
                                    setCallbackPhone("");
                                    setCallbackNote("");
                                  }}
                                  className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/15 px-3 py-1.5 text-xs font-bold text-amber-200 transition hover:bg-amber-500/25"
                                >
                                  <PhoneCall className="h-3.5 w-3.5" />
                                  <span>Disagree / Request Callback</span>
                                </button>
                              )}

                              {item.hostPhone ? (
                                <a
                                  href={`tel:${item.hostPhone}`}
                                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.05] px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-orange-400/50 hover:text-orange-300"
                                >
                                  <Phone className="h-3.5 w-3.5" />
                                  <span>Call Host</span>
                                </a>
                              ) : null}
                            </div>

                            {isCallbackFormOpen ? (
                              <div className="space-y-2.5 rounded-2xl border border-amber-500/30 bg-[#090b10] p-3.5">
                                <div className="text-xs font-semibold text-amber-200">
                                  Notify @{item.actorUsername} to call you back
                                </div>
                                <div className="grid gap-2 sm:grid-cols-2">
                                  <input
                                    type="tel"
                                    value={callbackPhone}
                                    onChange={(e) =>
                                      setCallbackPhone(e.target.value)
                                    }
                                    placeholder="Your phone (e.g. +91 98765 43210)"
                                    className="rounded-xl border border-white/12 bg-[#121622] px-3 py-2 text-xs text-white outline-none focus:border-amber-400"
                                  />
                                  <input
                                    type="text"
                                    value={callbackNote}
                                    onChange={(e) =>
                                      setCallbackNote(e.target.value)
                                    }
                                    placeholder="Reason / question for host..."
                                    className="rounded-xl border border-white/12 bg-[#121622] px-3 py-2 text-xs text-white outline-none focus:border-amber-400"
                                  />
                                </div>
                                <div className="flex items-center justify-end gap-2">
                                  <button
                                    type="button"
                                    onClick={() => setActiveCallbackId(null)}
                                    className="rounded-xl border border-white/10 px-3 py-1.5 text-xs text-slate-300 hover:bg-white/[0.06]"
                                  >
                                    Cancel
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isResponding}
                                    onClick={() =>
                                      void handleRequestCallback(item)
                                    }
                                    className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-1.5 text-xs font-bold text-zinc-950 transition hover:brightness-110 disabled:opacity-50"
                                  >
                                    {isResponding ? (
                                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                    ) : (
                                      <PhoneCall className="h-3.5 w-3.5" />
                                    )}
                                    <span>Send Callback Request</span>
                                  </button>
                                </div>
                              </div>
                            ) : null}
                          </div>
                        ) : null}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </ModalPortal>
      ) : null}
    </>
  );
}
