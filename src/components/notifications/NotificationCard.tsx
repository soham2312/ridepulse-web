"use client";

import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Loader2,
  Phone,
  PhoneCall,
  UserCheck,
  X,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { extractApiErrorMessage } from "@/api/client";
import {
  useAcceptFriendRequestMutation,
  useDeclineFriendRequestMutation,
  useGetFriendshipStatusQuery,
} from "@/api/friends.api";
import {
  useMarkNotificationReadMutation,
  useRespondToNotificationMutation,
} from "@/api/notifications.api";
import { useAuthSession } from "@/hooks/useAuthSession";
import { rememberRiderIds } from "@/lib/riderDirectory";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { setActiveCallbackNotifId } from "@/store/slices/notificationsSlice";
import type { FieldChange, NotificationItem } from "@/types/notification";

export interface NotificationCardProps {
  item: NotificationItem;
  onOpenTrip: (item: NotificationItem) => void;
}

const DEFAULT_BADGE = {
  label: "Trip Change",
  badgeClass: "border-orange-500/40 bg-orange-500/15 text-orange-300",
} as const;

const BADGE_BY_TYPE: Record<string, { label: string; badgeClass: string }> = {
  CALLBACK_REQUESTED: {
    label: "Callback Requested",
    badgeClass: "border-amber-500/40 bg-amber-500/15 text-amber-300",
  },
  TRIP_CANCELLED: {
    label: "Trip Cancelled",
    badgeClass: "border-rose-500/40 bg-rose-500/15 text-rose-300",
  },
  RIDER_JOINED: {
    label: "Rider Joined",
    badgeClass: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
  },
  RIDER_LEFT: {
    label: "Rider Left",
    badgeClass: "border-slate-500/40 bg-slate-500/15 text-slate-300",
  },
  FRIEND_REQUEST_RECEIVED: {
    label: "Friend Request",
    badgeClass: "border-sky-500/40 bg-sky-500/15 text-sky-300",
  },
  FRIEND_REQUEST_ACCEPTED: {
    label: "New Friend",
    badgeClass: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
  },
  TRIP_INVITE: {
    label: "Trip Invite",
    badgeClass: "border-purple-500/40 bg-purple-500/15 text-purple-300",
  },
  TRIP_STARTED: {
    label: "Ride Started",
    badgeClass: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
  },
  TRIP_COMPLETED: {
    label: "Trip Completed",
    badgeClass: "border-teal-500/40 bg-teal-500/15 text-teal-300",
  },
  TRIP_UPDATED: DEFAULT_BADGE,
};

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

export function NotificationCard({ item, onOpenTrip }: NotificationCardProps) {
  const dispatch = useAppDispatch();
  const { notify } = useAuthSession();
  const activeCallbackId = useAppSelector(
    (s) => s.notifications.activeCallbackNotifId
  );

  const [callbackPhone, setCallbackPhone] = useState<string>("");
  const [callbackNote, setCallbackNote] = useState<string>("");
  const [friendResolution, setFriendResolution] = useState<
    "ACCEPTED" | "DECLINED" | null
  >(null);
  const [respondToNotification, { isLoading: isResponding }] =
    useRespondToNotificationMutation();
  const [markRead] = useMarkNotificationReadMutation();
  const [acceptFriend, { isLoading: isAcceptingFriend }] =
    useAcceptFriendRequestMutation();
  const [declineFriend, { isLoading: isDecliningFriend }] =
    useDeclineFriendRequestMutation();
  const { data: liveFriendStatus } = useGetFriendshipStatusQuery(
    item.actorRiderId,
    { skip: item.type !== "FRIEND_REQUEST_RECEIVED" }
  );

  const isCallbackFormOpen = activeCallbackId === item.id;
  const isPendingAgreement =
    item.type === "TRIP_UPDATED" && item.agreementStatus === "PENDING";

  const handleAcceptFriend = async () => {
    try {
      await acceptFriend(item.actorRiderId).unwrap();
      if (!item.isRead) {
        void markRead(item.id);
      }
      setFriendResolution("ACCEPTED");
      notify({
        kind: "success",
        text: `You and @${item.actorUsername} are now riding friends!`,
      });
    } catch (err) {
      notify({
        kind: "error",
        text: extractApiErrorMessage(err, "Could not accept friend request."),
      });
    }
  };

  const handleDeclineFriend = async () => {
    try {
      await declineFriend(item.actorRiderId).unwrap();
      if (!item.isRead) {
        void markRead(item.id);
      }
      setFriendResolution("DECLINED");
      notify({
        kind: "info",
        text: `Declined friend request from @${item.actorUsername}.`,
      });
    } catch (err) {
      notify({
        kind: "error",
        text: extractApiErrorMessage(err, "Could not decline friend request."),
      });
    }
  };

  const handleAgree = async () => {
    if (item.rideId === null) return;
    try {
      await respondToNotification({
        notificationId: item.id,
        rideId: item.rideId,
        action: "AGREE",
      }).unwrap();
      if (isCallbackFormOpen) {
        dispatch(setActiveCallbackNotifId(null));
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

  const handleRequestCallback = async () => {
    if (item.rideId === null) return;
    try {
      await respondToNotification({
        notificationId: item.id,
        rideId: item.rideId,
        action: "REQUEST_CALLBACK",
        callbackPhone: callbackPhone.trim() || null,
        callbackNote: callbackNote.trim() || null,
      }).unwrap();
      dispatch(setActiveCallbackNotifId(null));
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

  return (
    <article
      className={`space-y-3 rounded-2xl border p-3.5 transition sm:p-4 ${
        isPendingAgreement
          ? "border-orange-500/40 bg-[#121521]"
          : !item.isRead
          ? "border-white/15 bg-[#11141e]"
          : "border-white/[0.07] bg-[#0a0c12]"
      }`}
    >
      {/* Top Meta Row: stacks cleanly on narrow mobile, inline on tablet+ */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            {(() => {
              const badge = BADGE_BY_TYPE[item.type] ?? DEFAULT_BADGE;
              return (
                <span
                  className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${badge.badgeClass}`}
                >
                  {badge.label}
                </span>
              );
            })()}
            <span className="font-mono text-[11px] text-slate-400">
              {new Date(item.createdAt).toLocaleString([], {
                month: "short",
                day: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </span>
          </div>
          <h3 className="break-words text-sm font-bold text-white">
            {item.title}
          </h3>
        </div>

        {item.rideId !== null ? (
          <button
            type="button"
            onClick={() => onOpenTrip(item)}
            className="inline-flex min-h-[36px] shrink-0 items-center justify-center self-start rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[11px] font-semibold text-slate-200 transition hover:border-orange-400/50 hover:text-orange-300"
          >
            View Trip
          </button>
        ) : (
          <Link
            href={`/riders/${encodeURIComponent(item.actorUsername)}`}
            onClick={() => {
              rememberRiderIds([
                { username: item.actorUsername, riderId: item.actorRiderId },
              ]);
              onOpenTrip(item);
            }}
            className="inline-flex min-h-[36px] shrink-0 items-center justify-center self-start rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[11px] font-semibold text-slate-200 transition hover:border-sky-400/50 hover:text-sky-300"
          >
            View Rider
          </Link>
        )}
      </div>

      <p className="break-words text-xs leading-relaxed text-slate-300">
        {item.message}
      </p>

      {/* Structured Field Diffs */}
      {item.changes && item.changes.length > 0 ? (
        <div className="space-y-1.5 rounded-xl border border-white/[0.07] bg-[#090b10] p-2.5 sm:p-3">
          {item.changes.map((chg, idx) => (
            <div
              key={`${chg.field}-${idx}`}
              className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 break-words font-mono text-[11px]"
            >
              <span className="font-semibold text-slate-300">{chg.label}:</span>
              <span className="text-rose-300 line-through">
                {formatChangeValue(chg, chg.oldValue)}
              </span>
              <ArrowRight className="h-3 w-3 shrink-0 text-slate-500" />
              <span className="font-semibold text-emerald-300">
                {formatChangeValue(chg, chg.newValue)}
              </span>
            </div>
          ))}
        </div>
      ) : null}

      {/* Host Note Callout */}
      {item.hostNote ? (
        <div className="break-words rounded-xl border border-orange-500/25 bg-orange-500/10 px-3 py-2 text-xs text-orange-200">
          <span className="font-semibold">Host Note:</span> &ldquo;{item.hostNote}
          &rdquo;
        </div>
      ) : null}

      {/* Host View: Rider Callback Details */}
      {item.type === "CALLBACK_REQUESTED" ? (
        <div className="flex flex-col gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 space-y-0.5 text-xs">
            <div className="font-semibold text-amber-200">
              @{item.actorUsername} requested a call back
            </div>
            {item.callbackNote ? (
              <div className="break-words text-slate-300">
                &ldquo;{item.callbackNote}&rdquo;
              </div>
            ) : null}
          </div>
          {item.callbackPhone ? (
            <a
              href={`tel:${item.callbackPhone}`}
              className="inline-flex min-h-[38px] w-full shrink-0 items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-3 py-1.5 text-xs font-bold text-zinc-950 transition hover:brightness-110 sm:w-auto"
            >
              <PhoneCall className="h-3.5 w-3.5" />
              <span>Call {item.callbackPhone}</span>
            </a>
          ) : null}
        </div>
      ) : null}

      {/* Friend Request Inline Accept / Decline Controls */}
      {item.type === "FRIEND_REQUEST_RECEIVED" ? (
        <div className="flex flex-wrap items-center gap-2 pt-1">
          {friendResolution === "ACCEPTED" ||
          liveFriendStatus?.status === "FRIENDS" ? (
            <span className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-300">
              <UserCheck className="h-3.5 w-3.5" />
              <span>Friends Connected</span>
            </span>
          ) : friendResolution === "DECLINED" ? (
            <span className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-slate-400">
              <span>Request Declined</span>
            </span>
          ) : (
            <>
              <button
                type="button"
                disabled={isAcceptingFriend || isDecliningFriend}
                onClick={() => void handleAcceptFriend()}
                className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-3.5 py-1.5 text-xs font-bold text-zinc-950 shadow shadow-emerald-500/20 transition hover:brightness-110 disabled:opacity-50"
              >
                {isAcceptingFriend ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                )}
                <span>Accept Request</span>
              </button>
              <button
                type="button"
                disabled={isAcceptingFriend || isDecliningFriend}
                onClick={() => void handleDeclineFriend()}
                className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-rose-400/50 hover:text-rose-300 disabled:opacity-50"
              >
                <X className="h-3.5 w-3.5" />
                <span>Decline</span>
              </button>
            </>
          )}
        </div>
      ) : null}

      {/* Rider View: Agree / Request Callback Controls */}
      {item.type === "TRIP_UPDATED" ? (
        <div className="space-y-2.5 pt-1">
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
            {item.agreementStatus === "AGREED" ? (
              <span className="inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-300 sm:w-auto">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Agreed to Changes</span>
              </span>
            ) : (
              <button
                type="button"
                disabled={isResponding}
                onClick={() => void handleAgree()}
                className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-3.5 py-2 text-xs font-bold text-zinc-950 shadow shadow-emerald-500/20 transition hover:brightness-110 disabled:opacity-50 sm:w-auto"
              >
                <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                <span>Agree to Changes</span>
              </button>
            )}

            {item.agreementStatus === "CALLBACK_REQUESTED" ? (
              <span className="inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-xl border border-amber-500/35 bg-amber-500/15 px-3 py-1.5 text-xs font-bold text-amber-300 sm:w-auto">
                <AlertTriangle className="h-3.5 w-3.5" />
                <span>Callback Requested</span>
              </span>
            ) : (
              <button
                type="button"
                onClick={() => {
                  dispatch(
                    setActiveCallbackNotifId(
                      isCallbackFormOpen ? null : item.id
                    )
                  );
                  setCallbackPhone("");
                  setCallbackNote("");
                }}
                className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/15 px-3 py-2 text-xs font-bold text-amber-200 transition hover:bg-amber-500/25 sm:w-auto"
              >
                <PhoneCall className="h-3.5 w-3.5" />
                <span>Disagree / Request Callback</span>
              </button>
            )}

            {item.hostPhone ? (
              <a
                href={`tel:${item.hostPhone}`}
                className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.05] px-3 py-2 text-xs font-semibold text-slate-200 transition hover:border-orange-400/50 hover:text-orange-300 sm:w-auto"
              >
                <Phone className="h-3.5 w-3.5" />
                <span>Call Host</span>
              </a>
            ) : null}
          </div>

          {isCallbackFormOpen ? (
            <div className="space-y-2.5 rounded-2xl border border-amber-500/30 bg-[#090b10] p-3 sm:p-3.5">
              <div className="text-xs font-semibold text-amber-200">
                Notify @{item.actorUsername} to call you back
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <input
                  type="tel"
                  value={callbackPhone}
                  onChange={(e) => setCallbackPhone(e.target.value)}
                  placeholder="Your phone (e.g. +91 98765 43210)"
                  className="min-h-[40px] w-full rounded-xl border border-white/12 bg-[#121622] px-3 py-2 text-xs text-white outline-none focus:border-amber-400"
                />
                <input
                  type="text"
                  value={callbackNote}
                  onChange={(e) => setCallbackNote(e.target.value)}
                  placeholder="Reason / question for host..."
                  className="min-h-[40px] w-full rounded-xl border border-white/12 bg-[#121622] px-3 py-2 text-xs text-white outline-none focus:border-amber-400"
                />
              </div>
              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-end">
                <button
                  type="button"
                  onClick={() => dispatch(setActiveCallbackNotifId(null))}
                  className="min-h-[38px] rounded-xl border border-white/10 px-3 py-1.5 text-xs text-slate-300 hover:bg-white/[0.06]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isResponding}
                  onClick={() => void handleRequestCallback()}
                  className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-1.5 text-xs font-bold text-zinc-950 transition hover:brightness-110 disabled:opacity-50"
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
    </article>
  );
}
