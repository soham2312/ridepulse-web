"use client";

export function AppHeader() {
  return (
    <header className="relative overflow-hidden rounded-3xl border border-zinc-800/90 bg-gradient-to-br from-zinc-900/95 via-zinc-900/75 to-zinc-950 p-6 shadow-2xl sm:p-8">
      <div className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-emerald-500/10 blur-3xl" />

      <div className="relative space-y-2.5">
        <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-xs font-medium tracking-wide text-emerald-300">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
          RidePulse
        </div>

        <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
          Find your pack. Ride your kind of road.
        </h1>

        <p className="max-w-xl text-sm text-zinc-400">
          Sign in with Google, tune your two-level riding preferences, and explore
          routes matched to your terrain, pace, and distance.
        </p>
      </div>
    </header>
  );
}
