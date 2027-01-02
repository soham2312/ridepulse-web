"use client";

import {
  AlertTriangle,
  ArrowRight,
  BellRing,
  Check,
  CheckCircle2,
  Phone,
  PhoneCall,
} from "lucide-react";
import { useState } from "react";
import { extractApiErrorMessage } from "@/api/client";
import { useRespondToNotificationMutation } from "@/api/notifications.api";
import { useAuthSession } from "@/hooks/useAuthSession";
import type { FieldChange, RideChangeSummary } from "@/types/notification";

export interface TripChangeBannerProps {
  rideId: number;
  isHost: boolean;
  hostPhone: string | null;
  latestChange: RideChangeSummary;
}

function formatChangeVal(chg: FieldChange, val: string | null): string {
  if (!val) return "Unset";
  if (chg.field === "startTime") {
    const d = new Date(val);
    if (!Number.isNaN(d.getTime())) {
      return d.toLocaleString([], {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    }
  }
  return val;
}

export function TripChangeBanner({
  rideId,
  isHost,
  hostPhone,
  latestChange,
}: TripChangeBannerProps) {
  const { notify } = useAuthSession();
  const [showCallbackForm, setShowCallbackForm] = useState<boolean>(false);
  const [callbackPhone, setCallbackPhone] = useState<string>("");
  const [callbackNote, setCallbackNote] = useState<string>("");

  const [respondToNotification, { isLoading: isResponding }] =
    useRespondToNotificationMutation();

  const handleAgree = async (notificationId: number) => {
    try {
      await respondToNotification({
        notificationId,
        rideId,
        action: "AGREE",
      }).unwrap();
      setShowCallbackForm(false);
      notify({
        kind: "success",
        text: "Confirmed agreement to the updated trip details.",
      });
    } catch (err) {
      notify({
        kind: "error",
        text: extractApiErrorMessage(err, "Could not confirm agreement."),
      });
    }
  };

  const handleCallback = async (notificationId: number) => {
    try {
      await respondToNotification({
        notificationId,
        rideId,
        action: "REQUEST_CALLBACK",
        callbackPhone: callbackPhone.trim() || null,
        callbackNote: callbackNote.trim() || null,
      }).unwrap();
      setShowCallbackForm(false);
      setCallbackPhone("");
      setCallbackNote("");
      notify({
        kind: "info",
        text: "Callback request sent to the trip host.",
      });
    } catch (err) {
      notify({
        kind: "error",
        text: extractApiErrorMessage(err, "Could not request callback."),
      });
    }
  };

  return (
    <div className="space-y-3 rounded-2xl border border-orange-500/35 bg-[#121521] p-3.5 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-bold text-orange-300">
          <BellRing className="h-4 w-4 shrink-0 text-orange-400" />
          <span>
            {latestChange.changeType === "TRIP_CANCELLED"
              ? "Trip Cancelled Notice"
              : "Latest Trip Change"}
          </span>
        </div>
        <span className="font-mono text-[11px] text-slate-400">
          {new Date(latestChange.createdAt).toLocaleString([], {
            month: "short",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          })}
        </span>
      </div>

      {latestChange.changes.length > 0 ? (
        <div className="space-y-1.5 rounded-xl border border-white/[0.07] bg-[#090b10] p-2.5 sm:p-3">
          {latestChange.changes.map((chg, idx) => (
            <div
              key={`${chg.field}-${idx}`}
              className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 break-words font-mono text-[11px]"
            >
              <span className="font-semibold text-slate-300">{chg.label}:</span>
              <span className="text-rose-300 line-through">
                {formatChangeVal(chg, chg.oldValue)}
              </span>
              <ArrowRight className="h-3 w-3 shrink-0 text-slate-500" />
              <span className="font-semibold text-emerald-300">
                {formatChangeVal(chg, chg.newValue)}
              </span>
            </div>
          ))}
        </div>
      ) : null}

      {latestChange.hostNote ? (
        <p className="break-words text-xs text-orange-200">
          <span className="font-semibold">Host Note:</span> &ldquo;
          {latestChange.hostNote}&rdquo;
        </p>
      ) : null}

      {/* Host Roll-Call Summary */}
      {isHost && latestChange.totalNotified > 0 ? (
        <div className="space-y-2.5 border-t border-white/[0.08] pt-3">
          <div className="grid grid-cols-3 gap-1.5 font-mono text-[11px] sm:flex sm:flex-wrap sm:gap-2 sm:text-xs">
            <span className="rounded-lg border border-emerald-500/35 bg-emerald-500/15 px-2 py-1 text-center font-semibold text-emerald-300 sm:px-2.5">
              {latestChange.agreedCount}/{latestChange.totalNotified} Agreed
            </span>
            <span className="rounded-lg border border-amber-500/35 bg-amber-500/15 px-2 py-1 text-center font-semibold text-amber-300 sm:px-2.5">
              {latestChange.callbackRequestedCount} Callback
            </span>
            <span className="rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-center text-slate-300 sm:px-2.5">
              {latestChange.pendingCount} Pending
            </span>
          </div>

          {latestChange.callbackRequests.length > 0 ? (
            <div className="space-y-2">
              <div className="text-xs font-semibold text-amber-200">
                Riders Requesting a Callback:
              </div>
              {latestChange.callbackRequests.map((cb) => (
                <div
                  key={cb.notificationId}
                  className="flex flex-col gap-2 rounded-xl border border-amber-500/30 bg-[#090b10] px-3 py-2.5 text-xs sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <span className="font-mono font-semibold text-white">
                      @{cb.username}
                    </span>
                    {cb.callbackNote ? (
                      <span className="ml-2 break-words text-slate-300">
                        &ldquo;{cb.callbackNote}&rdquo;
                      </span>
                    ) : null}
                  </div>
                  {cb.callbackPhone ? (
                    <a
                      href={`tel:${cb.callbackPhone}`}
                      className="inline-flex min-h-[36px] shrink-0 items-center justify-center gap-1 rounded-lg bg-amber-500 px-2.5 py-1 font-bold text-zinc-950 hover:brightness-110"
                    >
                      <PhoneCall className="h-3 w-3" />
                      <span>Call {cb.callbackPhone}</span>
                    </a>
                  ) : null}
                </div>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Joined Rider Inline Agreement / Callback Controls */}
      {!isHost &&
      latestChange.myNotificationId &&
      latestChange.changeType === "TRIP_UPDATED" ? (
        <div className="space-y-2.5 border-t border-white/[0.08] pt-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
            {latestChange.myAgreementStatus === "AGREED" ? (
              <span className="inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-300 sm:w-auto">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>You Agreed to Changes</span>
              </span>
            ) : (
              <button
                type="button"
                disabled={isResponding}
                onClick={() => void handleAgree(latestChange.myNotificationId!)}
                className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-3.5 py-2 text-xs font-bold text-zinc-950 transition hover:brightness-110 disabled:opacity-50 sm:w-auto"
              >
                <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                <span>Agree to Changes</span>
              </button>
            )}

            {latestChange.myAgreementStatus === "CALLBACK_REQUESTED" ? (
              <span className="inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-xl border border-amber-500/35 bg-amber-500/15 px-3 py-1.5 text-xs font-bold text-amber-300 sm:w-auto">
                <AlertTriangle className="h-3.5 w-3.5" />
                <span>Callback Requested</span>
              </span>
            ) : (
              <button
                type="button"
                onClick={() => setShowCallbackForm((prev) => !prev)}
                className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/15 px-3 py-2 text-xs font-bold text-amber-200 transition hover:bg-amber-500/25 sm:w-auto"
              >
                <PhoneCall className="h-3.5 w-3.5" />
                <span>Disagree / Request Callback</span>
              </button>
            )}

            {hostPhone ? (
              <a
                href={`tel:${hostPhone}`}
                className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.05] px-3 py-2 text-xs font-semibold text-slate-200 hover:border-orange-400/50 hover:text-orange-300 sm:w-auto"
              >
                <Phone className="h-3.5 w-3.5" />
                <span>Call Host</span>
              </a>
            ) : null}
          </div>

          {showCallbackForm ? (
            <div className="space-y-2 rounded-xl border border-amber-500/30 bg-[#090b10] p-3">
              <div className="grid gap-2 sm:grid-cols-2">
                <input
                  type="tel"
                  value={callbackPhone}
                  onChange={(e) => setCallbackPhone(e.target.value)}
                  placeholder="Your phone (optional)"
                  className="min-h-[40px] w-full rounded-xl border border-white/12 bg-[#121622] px-3 py-2 text-xs text-white outline-none focus:border-amber-400"
                />
                <input
                  type="text"
                  value={callbackNote}
                  onChange={(e) => setCallbackNote(e.target.value)}
                  placeholder="Question / note for host..."
                  className="min-h-[40px] w-full rounded-xl border border-white/12 bg-[#121622] px-3 py-2 text-xs text-white outline-none focus:border-amber-400"
                />
              </div>
              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setShowCallbackForm(false)}
                  className="min-h-[38px] rounded-xl border border-white/10 px-3 py-1.5 text-xs text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isResponding}
                  onClick={() =>
                    void handleCallback(latestChange.myNotificationId!)
                  }
                  className="min-h-[38px] rounded-xl bg-amber-500 px-3.5 py-1.5 text-xs font-bold text-zinc-950"
                >
                  Send Callback Request
                </button>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
