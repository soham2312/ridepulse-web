"use client";

import { BellRing, Loader2, MapPin, Phone, Plus, Trash2, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { extractApiErrorMessage } from "@/api/client";
import { useUpdateRideMutation } from "@/api/rides.api";
import { ModalPortal } from "@/components/ui/ModalPortal";
import { useAuthSession } from "@/hooks/useAuthSession";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import type {
  CreateRideStopPayload,
  RideDetailResponse,
  RideStatus,
  StopType,
} from "@/types/ride";

export interface EditRideModalProps {
  detail: RideDetailResponse;
  onClose: () => void;
  onUpdated: () => void;
}

const STOP_TYPES: Array<{ value: StopType; label: string }> = [
  { value: "meetup", label: "Meetup" },
  { value: "fuel", label: "Fuel" },
  { value: "food", label: "Food / Chai" },
  { value: "viewpoint", label: "Viewpoint" },
  { value: "destination", label: "Destination" },
];

function toDatetimeLocalValue(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function EditRideModal({
  detail,
  onClose,
  onUpdated,
}: EditRideModalProps) {
  useBodyScrollLock(true);

  const { notify } = useAuthSession();
  const [updateRide, { isLoading }] = useUpdateRideMutation();

  const { ride, stops: initialStops, hostPhone: initialHostPhone } = detail;
  const joinedRiderCount = Math.max(0, ride.participantCount - 1);

  const [title, setTitle] = useState<string>(ride.title);
  const [routeSummary, setRouteSummary] = useState<string>(
    ride.routeSummary ?? ""
  );
  const [description, setDescription] = useState<string>(
    ride.description ?? ""
  );
  const [rideStyle, setRideStyle] = useState<"chill" | "touring" | "spirited">(
    ride.rideStyle === "chill" || ride.rideStyle === "spirited"
      ? ride.rideStyle
      : "touring"
  );
  const [distanceKm, setDistanceKm] = useState<string>(
    ride.distanceKm ? String(ride.distanceKm) : ""
  );
  const [maxRiders, setMaxRiders] = useState<string>(
    ride.maxRiders ? String(ride.maxRiders) : ""
  );
  const [startLocal, setStartLocal] = useState<string>(() =>
    toDatetimeLocalValue(ride.startTime)
  );
  const [status, setStatus] = useState<RideStatus>(
    (ride.status as RideStatus) || "planned"
  );
  const [hostPhone, setHostPhone] = useState<string>(initialHostPhone ?? "");
  const [hostNote, setHostNote] = useState<string>("");
  const [stops, setStops] = useState<CreateRideStopPayload[]>(() =>
    initialStops.length > 0
      ? initialStops.map((s) => ({
          name: s.name,
          stopType: (s.stopType as StopType) || "meetup",
          lat: s.lat,
          lng: s.lng,
          plannedArrival: s.plannedArrival,
        }))
      : [{ name: "", stopType: "meetup" }]
  );
  const [formError, setFormError] = useState<string | null>(null);

  const updateStop = (idx: number, patch: Partial<CreateRideStopPayload>) => {
    setStops((prev) =>
      prev.map((s, i) => (i === idx ? { ...s, ...patch } : s))
    );
  };

  const addStopRow = () => {
    setStops((prev) => [...prev, { name: "", stopType: "food" }]);
  };

  const removeStopRow = (idx: number) => {
    setStops((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!title.trim() || !routeSummary.trim()) {
      setFormError("Trip title and route summary are required.");
      return;
    }

    const parsedDate = new Date(startLocal);
    if (Number.isNaN(parsedDate.getTime())) {
      setFormError("Please enter a valid start date and time.");
      return;
    }

    const cleanedStops = stops
      .map((s) => ({ ...s, name: s.name.trim() }))
      .filter((s) => s.name.length > 0);

    try {
      await updateRide({
        rideId: ride.id,
        title: title.trim(),
        routeSummary: routeSummary.trim(),
        description: description.trim() || "",
        rideStyle,
        distanceKm: distanceKm ? Number(distanceKm) : null,
        maxRiders: maxRiders ? Number(maxRiders) : null,
        startTime: parsedDate.toISOString(),
        status,
        hostPhone: hostPhone.trim() || "",
        hostNote: hostNote.trim() || null,
        stops: cleanedStops,
      }).unwrap();

      notify({
        kind: "success",
        text:
          status === "completed"
            ? "Trip marked completed! Change history will auto-purge after the 24-hour grace window."
            : joinedRiderCount > 0
            ? `Trip updated! Sent live notifications to all ${joinedRiderCount} joined rider(s).`
            : "Trip details updated!",
      });
      onUpdated();
    } catch (err) {
      setFormError(extractApiErrorMessage(err, "Could not update trip."));
    }
  };

  return (
    <ModalPortal>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Edit trip and notify joined riders"
        onClick={onClose}
        className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm sm:p-6"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-white/12 bg-[#0f1118] shadow-2xl"
        >
          <div className="flex shrink-0 items-start justify-between gap-4 border-b border-white/[0.08] px-6 pt-6 pb-4 sm:px-7">
            <div>
              <h2 className="font-display text-xl font-bold text-white">
                Edit Trip &amp; Notify Pack
              </h2>
              <p className="mt-0.5 text-xs text-slate-400">
                {joinedRiderCount > 0
                  ? `All ${joinedRiderCount} joined rider(s) will receive a notification to agree or request a callback.`
                  : "Update schedule, stops, status, or post an update note."}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
              aria-label="Close edit modal"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <form
            onSubmit={(e) => void handleSubmit(e)}
            className="flex min-h-0 flex-1 flex-col"
          >
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-6 py-5 sm:px-7">
              {formError ? (
                <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
                  {formError}
                </div>
              ) : null}

              {/* Host Change Note Banner */}
              <div className="space-y-2 rounded-2xl border border-orange-500/30 bg-orange-500/[0.08] p-4">
                <label className="block space-y-1.5 text-xs font-semibold text-orange-200">
                  <span className="inline-flex items-center gap-1.5">
                    <BellRing className="h-3.5 w-3.5 text-orange-400" />
                    <span>Reason / Update Message for Joined Riders</span>
                  </span>
                  <input
                    type="text"
                    value={hostNote}
                    onChange={(e) => setHostNote(e.target.value)}
                    placeholder="e.g. Shifting rollout by 45 mins due to dense morning fog..."
                    className="w-full rounded-xl border border-white/15 bg-[#090b10] px-3.5 py-2.5 text-sm text-white outline-none focus:border-orange-400"
                  />
                </label>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block space-y-1.5 text-xs font-semibold text-slate-300">
                  <span>Trip Title *</span>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full rounded-xl border border-white/12 bg-[#090b10] px-3.5 py-2.5 text-sm text-white outline-none focus:border-orange-400"
                  />
                </label>

                <label className="block space-y-1.5 text-xs font-semibold text-slate-300">
                  <span>Route Summary *</span>
                  <input
                    type="text"
                    required
                    value={routeSummary}
                    onChange={(e) => setRouteSummary(e.target.value)}
                    className="w-full rounded-xl border border-white/12 bg-[#090b10] px-3.5 py-2.5 text-sm text-white outline-none focus:border-orange-400"
                  />
                </label>
              </div>

              <div className="grid gap-4 sm:grid-cols-4">
                <label className="block space-y-1.5 text-xs font-semibold text-slate-300 sm:col-span-2">
                  <span>Start Date &amp; Time</span>
                  <input
                    type="datetime-local"
                    required
                    value={startLocal}
                    onChange={(e) => setStartLocal(e.target.value)}
                    className="w-full rounded-xl border border-white/12 bg-[#090b10] px-3 py-2 text-xs text-white outline-none focus:border-orange-400"
                  />
                </label>

                <label className="block space-y-1.5 text-xs font-semibold text-slate-300">
                  <span>Distance (km)</span>
                  <input
                    type="number"
                    min={1}
                    value={distanceKm}
                    onChange={(e) => setDistanceKm(e.target.value)}
                    className="w-full rounded-xl border border-white/12 bg-[#090b10] px-3 py-2 text-sm text-white outline-none focus:border-orange-400"
                  />
                </label>

                <label className="block space-y-1.5 text-xs font-semibold text-slate-300">
                  <span>Max Riders</span>
                  <input
                    type="number"
                    min={Math.max(2, ride.participantCount)}
                    value={maxRiders}
                    onChange={(e) => setMaxRiders(e.target.value)}
                    className="w-full rounded-xl border border-white/12 bg-[#090b10] px-3 py-2 text-sm text-white outline-none focus:border-orange-400"
                  />
                </label>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-1.5 text-xs font-semibold text-slate-300">
                  <span>Riding Pace</span>
                  <div className="grid grid-cols-3 gap-1 rounded-xl border border-white/10 bg-[#090b10] p-1">
                    {(["chill", "touring", "spirited"] as const).map((pace) => (
                      <button
                        key={pace}
                        type="button"
                        onClick={() => setRideStyle(pace)}
                        className={`rounded-lg py-1.5 text-xs font-semibold capitalize transition ${
                          rideStyle === pace
                            ? "bg-orange-500 text-zinc-950"
                            : "text-slate-400 hover:text-white"
                        }`}
                      >
                        {pace}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="block space-y-1.5 text-xs font-semibold text-slate-300">
                  <span>Trip Status</span>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as RideStatus)}
                    className="w-full rounded-xl border border-white/12 bg-[#090b10] px-3 py-2 text-xs text-white outline-none focus:border-orange-400"
                  >
                    <option value="planned">Upcoming (Planned)</option>
                    <option value="active">Ongoing (Active)</option>
                    <option value="completed">
                      Completed (Purges alerts after 24h)
                    </option>
                    <option value="cancelled">Cancelled (Notify pack)</option>
                  </select>
                </label>

                <label className="block space-y-1.5 text-xs font-semibold text-slate-300">
                  <span className="inline-flex items-center gap-1">
                    <Phone className="h-3 w-3 text-emerald-400" />
                    <span>Callback Phone (Pack Only)</span>
                  </span>
                  <input
                    type="tel"
                    value={hostPhone}
                    onChange={(e) => setHostPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full rounded-xl border border-white/12 bg-[#090b10] px-3 py-2 text-xs text-white outline-none focus:border-orange-400"
                  />
                </label>
              </div>

              <label className="block space-y-1.5 text-xs font-semibold text-slate-300">
                <span>Trip Notes</span>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-xl border border-white/12 bg-[#090b10] px-3.5 py-2 text-sm text-white outline-none focus:border-orange-400"
                />
              </label>

              {/* Planned Stops Editor */}
              <div className="space-y-2.5 rounded-2xl border border-white/[0.08] bg-[#0a0c12] p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                    <MapPin className="h-3.5 w-3.5 text-emerald-400" />
                    <span>Planned Stops</span>
                  </div>
                  <button
                    type="button"
                    onClick={addStopRow}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/12 bg-white/[0.05] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-white/[0.1]"
                  >
                    <Plus className="h-3 w-3" />
                    <span>Add Stop</span>
                  </button>
                </div>

                <div className="space-y-2">
                  {stops.map((stop, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <span className="w-5 text-center font-mono text-xs text-slate-500">
                        {idx + 1}.
                      </span>
                      <select
                        value={stop.stopType}
                        onChange={(e) =>
                          updateStop(idx, {
                            stopType: e.target.value as StopType,
                          })
                        }
                        className="rounded-xl border border-white/10 bg-[#121622] px-2.5 py-2 text-xs text-slate-200 outline-none"
                      >
                        {STOP_TYPES.map((st) => (
                          <option key={st.value} value={st.value}>
                            {st.label}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        value={stop.name}
                        onChange={(e) =>
                          updateStop(idx, { name: e.target.value })
                        }
                        placeholder="Stop name"
                        className="flex-1 rounded-xl border border-white/10 bg-[#121622] px-3 py-2 text-xs text-white outline-none focus:border-orange-400"
                      />
                      {stops.length > 1 ? (
                        <button
                          type="button"
                          onClick={() => removeStopRow(idx)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-white/10 hover:text-rose-400"
                          aria-label="Remove stop"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      ) : null}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex shrink-0 items-center justify-end gap-3 border-t border-white/[0.08] px-6 py-4 sm:px-7">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-white/12 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-white/[0.06]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isLoading}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 px-5 py-2.5 text-xs font-bold text-zinc-950 shadow-lg shadow-orange-500/20 transition hover:brightness-110 disabled:opacity-50"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Saving &amp; Notifying...</span>
                  </>
                ) : (
                  <span>
                    {status === "completed"
                      ? "Mark Trip Completed"
                      : joinedRiderCount > 0
                      ? `Save & Notify ${joinedRiderCount} Rider(s)`
                      : "Save Trip Changes"}
                  </span>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </ModalPortal>
  );
}
