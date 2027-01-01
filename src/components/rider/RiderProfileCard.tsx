"use client";

import type { RiderProfile, UpdateRiderPayload } from "@/types/rider";

export interface RiderProfileCardProps {
  rider: RiderProfile;
  draft: UpdateRiderPayload;
  isSaving: boolean;
  onDraftChange: (next: UpdateRiderPayload) => void;
  onSave: () => void;
  onSignOut: () => void;
}

export function RiderProfileCard({
  rider,
  draft,
  isSaving,
  onDraftChange,
  onSave,
  onSignOut,
}: RiderProfileCardProps) {
  const initials = (rider.displayName || rider.username || "R")
    .slice(0, 2)
    .toUpperCase();

  return (
    <section className="rounded-3xl border border-zinc-800/90 bg-zinc-900/60 p-6 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          {rider.avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={rider.avatarUrl}
              alt={rider.displayName ?? rider.username}
              className="h-12 w-12 rounded-full border border-zinc-700 object-cover"
            />
          ) : (
            <div className="flex h-12 w-12 items-center justify-center rounded-full border border-emerald-500/30 bg-emerald-500/15 text-sm font-bold text-emerald-300">
              {initials}
            </div>
          )}

          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-semibold text-white">
                @{rider.username}
              </h2>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                  rider.onboardingCompleted
                    ? "bg-emerald-500/15 text-emerald-300"
                    : "bg-amber-500/15 text-amber-300"
                }`}
              >
                {rider.onboardingCompleted ? "Ready to Ride" : "Complete Setup"}
              </span>
            </div>
            <p className="text-xs text-zinc-400">
              {rider.preferences.length} preference
              {rider.preferences.length === 1 ? "" : "s"} selected
              {rider.bikeModel ? ` • ${rider.bikeModel}` : ""}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onSave}
            disabled={isSaving}
            className="rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-50"
          >
            {isSaving ? "Saving..." : "Save Changes"}
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="rounded-xl border border-zinc-700 bg-zinc-900 px-3.5 py-2 text-xs font-medium text-zinc-300 transition hover:border-zinc-600 hover:bg-zinc-800"
          >
            Sign Out
          </button>
        </div>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <label className="block space-y-1.5 text-xs font-medium text-zinc-400">
          <span>Rider Handle</span>
          <input
            type="text"
            value={draft.username}
            onChange={(e) =>
              onDraftChange({ ...draft, username: e.target.value })
            }
            placeholder="soham_rides"
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none transition focus:border-emerald-500/60"
          />
        </label>

        <label className="block space-y-1.5 text-xs font-medium text-zinc-400">
          <span>Display Name</span>
          <input
            type="text"
            value={draft.displayName}
            onChange={(e) =>
              onDraftChange({ ...draft, displayName: e.target.value })
            }
            placeholder="Soham"
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none transition focus:border-emerald-500/60"
          />
        </label>

        <label className="block space-y-1.5 text-xs font-medium text-zinc-400">
          <span>Motorcycle</span>
          <input
            type="text"
            value={draft.bikeModel}
            onChange={(e) =>
              onDraftChange({ ...draft, bikeModel: e.target.value })
            }
            placeholder="e.g. Royal Enfield Himalayan 450"
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none transition focus:border-emerald-500/60"
          />
        </label>
      </div>
    </section>
  );
}
