"use client";

import type { RideSummary } from "@/types/ride";

export interface CompletedRidesSectionProps {
  rides: RideSummary[];
  isLoading: boolean;
  activeFilterCode: string;
  onSelectTagFilter: (optionCode: string) => void;
  onClearFilter: () => void;
}

const STYLE_BADGE_CLASSES: Record<string, string> = {
  chill: "border-sky-500/30 bg-sky-500/10 text-sky-300",
  touring: "border-amber-500/30 bg-amber-500/10 text-amber-300",
  spirited: "border-rose-500/30 bg-rose-500/10 text-rose-300",
};

export function CompletedRidesSection({
  rides,
  isLoading,
  activeFilterCode,
  onSelectTagFilter,
  onClearFilter,
}: CompletedRidesSectionProps) {
  return (
    <section className="rounded-3xl border border-zinc-800/90 bg-zinc-900/60 p-6 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <h2 className="text-lg font-semibold text-white">
              Completed Rides Archive
            </h2>
            <span className="rounded-full bg-zinc-800 px-2.5 py-0.5 text-xs font-medium text-zinc-300">
              {rides.length}
            </span>
          </div>
          <p className="text-xs text-zinc-400">
            Community routes tagged with Level 2 preferences — click any tag on a ride
            card to filter.
          </p>
        </div>

        {activeFilterCode ? (
          <button
            type="button"
            onClick={onClearFilter}
            className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-medium text-emerald-200 transition hover:bg-emerald-500/25"
          >
            <span>Filter: {activeFilterCode}</span>
            <span aria-hidden="true">×</span>
          </button>
        ) : null}
      </div>

      {isLoading ? (
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="h-40 animate-pulse rounded-2xl border border-zinc-800 bg-zinc-950/60"
            />
          ))}
        </div>
      ) : rides.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-950/60 p-8 text-center">
          <p className="text-sm font-medium text-zinc-300">
            No completed rides match this filter.
          </p>
          {activeFilterCode ? (
            <button
              type="button"
              onClick={onClearFilter}
              className="mt-3 rounded-xl bg-zinc-800 px-3.5 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-700"
            >
              Show all completed rides
            </button>
          ) : null}
        </div>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {rides.map((ride) => {
            const styleClass =
              STYLE_BADGE_CLASSES[ride.rideStyle] ??
              "border-zinc-700 bg-zinc-800 text-zinc-300";

            return (
              <article
                key={ride.id}
                className="group flex flex-col justify-between rounded-2xl border border-zinc-800/90 bg-zinc-950/75 p-5 transition hover:border-zinc-700"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="text-base font-semibold text-white group-hover:text-emerald-300 transition">
                      {ride.title}
                    </h3>

                    <div className="flex shrink-0 items-center gap-1.5">
                      {ride.distanceKm ? (
                        <span className="rounded-lg border border-zinc-800 bg-zinc-900 px-2 py-0.5 text-xs font-medium text-zinc-200">
                          {ride.distanceKm.toLocaleString()} km
                        </span>
                      ) : null}
                      <span
                        className={`rounded-lg border px-2 py-0.5 text-[11px] font-medium capitalize ${styleClass}`}
                      >
                        {ride.rideStyle}
                      </span>
                    </div>
                  </div>

                  {ride.routeSummary ? (
                    <p className="mt-1.5 font-mono text-xs text-emerald-400/90">
                      {ride.routeSummary}
                    </p>
                  ) : null}

                  {ride.description ? (
                    <p className="mt-2 text-xs leading-relaxed text-zinc-400">
                      {ride.description}
                    </p>
                  ) : null}
                </div>

                {ride.tags.length > 0 ? (
                  <div className="mt-4 flex flex-wrap gap-1.5 border-t border-zinc-800/70 pt-3">
                    {ride.tags.map((tag) => {
                      const isActiveTag = activeFilterCode === tag;
                      return (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => onSelectTagFilter(tag)}
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition ${
                            isActiveTag
                              ? "border-emerald-400 bg-emerald-500/20 text-emerald-200"
                              : "border-zinc-800 bg-zinc-900 text-zinc-400 hover:border-zinc-600 hover:text-zinc-200"
                          }`}
                        >
                          #{tag}
                        </button>
                      );
                    })}
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
