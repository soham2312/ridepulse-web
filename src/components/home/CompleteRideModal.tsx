"use client";

import { CheckCircle2, Flag, Loader2, Route, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { extractApiErrorMessage } from "@/api/client";
import { useCompleteRideMutation } from "@/api/rides.api";
import { ModalPortal } from "@/components/ui/ModalPortal";
import { useAuthSession } from "@/hooks/useAuthSession";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import type { RideSummary } from "@/types/ride";

export interface CompleteRideModalProps {
  ride: RideSummary;
  onClose: () => void;
  onCompleted: () => void;
}

export function CompleteRideModal({
  ride,
  onClose,
  onCompleted,
}: CompleteRideModalProps) {
  useBodyScrollLock(true);

  const { notify } = useAuthSession();
  const [completeRide, { isLoading }] = useCompleteRideMutation();

  const [distanceInput, setDistanceInput] = useState<string>(
    ride.distanceKm ? String(ride.distanceKm) : ""
  );
  const [completionNote, setCompletionNote] = useState<string>("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const packRidersToNotify = Math.max(0, ride.participantCount - 1);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const parsedKm = distanceInput.trim() ? Number(distanceInput.trim()) : null;
    if (
      parsedKm !== null &&
      (Number.isNaN(parsedKm) || parsedKm < 1 || parsedKm > 25_000)
    ) {
      setErrorMsg("Distance must be between 1 and 25,000 km.");
      return;
    }

    try {
      await completeRide({
        rideId: ride.id,
        actualDistanceKm: parsedKm,
        completionNote: completionNote.trim() || null,
      }).unwrap();

      notify({
        kind: "success",
        text:
          packRidersToNotify > 0
            ? `Trip completed! Notified ${packRidersToNotify} pack rider(s). Alerts auto-purge after 24h.`
            : "Trip marked completed! Logged to your completed expeditions.",
      });
      onCompleted();
    } catch (err) {
      setErrorMsg(extractApiErrorMessage(err, "Could not complete this ride."));
    }
  };

  return (
    <ModalPortal>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Complete trip"
        onClick={onClose}
        className="fixed inset-0 z-[75] flex items-end justify-center bg-black/80 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="rp-safe-pb flex w-full flex-col overflow-hidden rounded-t-3xl border border-white/15 bg-[#0f1118] shadow-2xl sm:max-w-md sm:rounded-3xl sm:pb-0"
        >
          <div className="flex items-start justify-between gap-3 border-b border-white/[0.08] px-5 pt-5 pb-3.5">
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-300">
                <Flag className="h-3.5 w-3.5" />
                <span>Finish &amp; Log Expedition</span>
              </div>
              <h3 className="mt-0.5 truncate font-display text-base font-bold text-white sm:text-lg">
                {ride.title}
              </h3>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close complete trip modal"
              className="rounded-xl p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4 p-5">
            <p className="text-xs leading-relaxed text-slate-300">
              Marking this ride completed logs the expedition for all{" "}
              <span className="font-semibold text-white">
                {ride.participantCount} participant
                {ride.participantCount === 1 ? "" : "s"}
              </span>
              {packRidersToNotify > 0
                ? `, sends a completion alert to ${packRidersToNotify} joined rider(s),`
                : ""}{" "}
              and schedules trip alerts for cleanup after the 24-hour grace
              window.
            </p>

            <label className="block space-y-1.5 text-xs font-semibold text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <Route className="h-3.5 w-3.5 text-orange-400" />
                <span>Final Distance Logged (km)</span>
              </span>
              <input
                type="number"
                min={1}
                max={25000}
                value={distanceInput}
                onChange={(e) => setDistanceInput(e.target.value)}
                placeholder="e.g. 540"
                className="min-h-[42px] w-full rounded-xl border border-white/12 bg-[#090b10] px-3.5 py-2 text-sm text-white outline-none focus:border-emerald-400"
              />
            </label>

            <label className="block space-y-1.5 text-xs font-semibold text-slate-300">
              <span>Wrap-Up Note for Pack (Optional)</span>
              <textarea
                rows={2}
                maxLength={500}
                value={completionNote}
                onChange={(e) => setCompletionNote(e.target.value)}
                placeholder="e.g. Safe arrival back home — great pace through the ghats!"
                className="w-full rounded-xl border border-white/12 bg-[#090b10] px-3.5 py-2 text-xs text-white outline-none focus:border-emerald-400"
              />
            </label>

            {errorMsg ? (
              <div className="rounded-xl border border-rose-500/35 bg-rose-500/12 px-3 py-2 text-xs text-rose-200">
                {errorMsg}
              </div>
            ) : null}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-white/10 px-3.5 py-2 text-xs font-medium text-slate-300 hover:bg-white/[0.06]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isLoading}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-4 py-2 text-xs font-bold text-zinc-950 shadow shadow-emerald-500/20 transition hover:brightness-110 disabled:opacity-50"
              >
                {isLoading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-3.5 w-3.5 stroke-[2.5]" />
                )}
                <span>Confirm &amp; Complete Ride</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </ModalPortal>
  );
}
