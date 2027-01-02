"use client";

import { Loader2, MapPin, Plus, Trash2, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { extractApiErrorMessage } from "@/api/client";
import { useCreateRideMutation } from "@/api/rides.api";
import { ModalPortal } from "@/components/ui/ModalPortal";
import { useAuthSession } from "@/hooks/useAuthSession";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import type { PreferenceCategory } from "@/types/preference";
import type { CreateRideStopPayload, StopType } from "@/types/ride";

export interface PostRideModalProps {
  categories: PreferenceCategory[];
  onClose: () => void;
  onCreated: (rideId: number) => void;
}

const STOP_TYPES: Array<{ value: StopType; label: string }> = [
  { value: "meetup", label: "Meetup" },
  { value: "fuel", label: "Fuel" },
  { value: "food", label: "Food / Chai" },
  { value: "viewpoint", label: "Viewpoint" },
  { value: "destination", label: "Destination" },
];

export function PostRideModal({
  categories,
  onClose,
  onCreated,
}: PostRideModalProps) {
  useBodyScrollLock(true);

  const { notify } = useAuthSession();
  const [createRide, { isLoading }] = useCreateRideMutation();

  const [title, setTitle] = useState<string>("");
  const [routeSummary, setRouteSummary] = useState<string>("");
  const [description, setDescription] = useState<string>("");
  const [hostPhone, setHostPhone] = useState<string>("");
  const [rideStyle, setRideStyle] = useState<"chill" | "touring" | "spirited">(
    "touring"
  );
  const [distanceKm, setDistanceKm] = useState<string>("250");
  const [maxRiders, setMaxRiders] = useState<string>("15");
  const [startLocal, setStartLocal] = useState<string>("2027-02-14T05:30");
  const [selectedOptionIds, setSelectedOptionIds] = useState<Set<number>>(
    () => new Set()
  );
  const [stops, setStops] = useState<CreateRideStopPayload[]>([
    { name: "", stopType: "meetup" },
    { name: "", stopType: "destination" },
  ]);
  const [formError, setFormError] = useState<string | null>(null);

  const toggleOption = (id: number) => {
    setSelectedOptionIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const updateStop = (
    idx: number,
    patch: Partial<CreateRideStopPayload>
  ) => {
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
      setFormError("Please enter a ride title and route summary.");
      return;
    }

    const parsedDate = new Date(startLocal);
    if (Number.isNaN(parsedDate.getTime())) {
      setFormError("Please select a valid start date and time.");
      return;
    }

    const cleanedStops = stops
      .map((s) => ({ ...s, name: s.name.trim() }))
      .filter((s) => s.name.length > 0);

    try {
      const created = await createRide({
        title: title.trim(),
        description: description.trim() || undefined,
        routeSummary: routeSummary.trim(),
        rideStyle,
        distanceKm: distanceKm ? Number(distanceKm) : null,
        maxRiders: maxRiders ? Number(maxRiders) : null,
        startTime: parsedDate.toISOString(),
        optionIds: Array.from(selectedOptionIds),
        stops: cleanedStops,
        hostPhone: hostPhone.trim() || null,
      }).unwrap();

      notify({
        kind: "success",
        text: `Trip "${created.ride.title}" is live! Riders can now join.`,
      });
      onCreated(created.ride.id);
    } catch (err) {
      setFormError(extractApiErrorMessage(err, "Could not publish trip."));
    }
  };

  return (
    <ModalPortal>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Post a new trip"
        onClick={onClose}
        className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm sm:p-6"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="flex max-h-[86vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-white/12 bg-[#0f1118] shadow-2xl"
        >
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-white/[0.08] px-6 pt-6 pb-4 sm:px-7">
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              Post a New Pack Trip
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Publish your route, planned stops, and riding pace so others can join.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-6 py-5 sm:px-7">
          {formError ? (
            <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
              {formError}
            </div>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block space-y-1.5 text-xs font-semibold text-slate-300">
              <span>
                Trip Title <span className="text-orange-400">*</span>
              </span>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Nandi Sunrise & Coffee Run"
                className="w-full rounded-xl border border-white/12 bg-[#090b10] px-3.5 py-2.5 text-sm text-white outline-none focus:border-orange-400"
              />
            </label>

            <label className="block space-y-1.5 text-xs font-semibold text-slate-300">
              <span>
                Route Summary <span className="text-orange-400">*</span>
              </span>
              <input
                type="text"
                required
                value={routeSummary}
                onChange={(e) => setRouteSummary(e.target.value)}
                placeholder="e.g. Bangalore -> Nandi Hills -> Lepakshi"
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
                min={2}
                value={maxRiders}
                onChange={(e) => setMaxRiders(e.target.value)}
                className="w-full rounded-xl border border-white/12 bg-[#090b10] px-3 py-2 text-sm text-white outline-none focus:border-orange-400"
              />
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5 text-xs font-semibold text-slate-300">
              <span>Riding Pace</span>
              <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-white/10 bg-[#090b10] p-1">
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
              <span>Trip Notes</span>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Gear requirements, meetup briefing, or breakfast spot..."
                className="w-full rounded-xl border border-white/12 bg-[#090b10] px-3.5 py-2 text-sm text-white outline-none focus:border-orange-400"
              />
            </label>

            <label className="block space-y-1.5 text-xs font-semibold text-slate-300">
              <span>Callback Phone (Pack Only)</span>
              <input
                type="tel"
                value={hostPhone}
                onChange={(e) => setHostPhone(e.target.value)}
                placeholder="Optional: +91 98765 43210"
                className="w-full rounded-xl border border-white/12 bg-[#090b10] px-3.5 py-2 text-sm text-white outline-none focus:border-orange-400"
              />
            </label>
          </div>

          {/* Ordered Stops Builder */}
          <div className="space-y-2.5 rounded-2xl border border-white/[0.08] bg-[#0a0c12] p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                <MapPin className="h-3.5 w-3.5 text-emerald-400" />
                <span>Planned Stops (Order of Ride)</span>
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
                      updateStop(idx, { stopType: e.target.value as StopType })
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
                    onChange={(e) => updateStop(idx, { name: e.target.value })}
                    placeholder="Stop name (e.g. Hebbal Shell Pump)"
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

          {/* Riding Style Tags */}
          {categories.length > 0 ? (
            <div className="space-y-2.5 rounded-2xl border border-white/[0.08] bg-[#0a0c12] p-4">
              <div className="text-xs font-semibold text-white">
                Tag Riding Style (helps match riders)
              </div>
              <div className="flex flex-wrap gap-1.5">
                {categories.slice(0, 3).flatMap((cat) =>
                  cat.options.slice(0, 6).map((opt) => {
                    const active = selectedOptionIds.has(opt.id);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => toggleOption(opt.id)}
                        className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                          active
                            ? "border-emerald-400 bg-emerald-500/20 text-emerald-200"
                            : "border-white/10 bg-[#131722] text-slate-300 hover:border-white/25"
                        }`}
                      >
                        {opt.name}
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          ) : null}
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
                  <span>Publishing...</span>
                </>
              ) : (
                <span>Publish Trip</span>
              )}
            </button>
          </div>
        </form>
        </div>
      </div>
    </ModalPortal>
  );
}
