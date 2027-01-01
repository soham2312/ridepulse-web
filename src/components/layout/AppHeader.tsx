"use client";

import { ENV } from "@/config/env";
import type { HealthResponse } from "@/types/health";

export interface AppHeaderProps {
  health: HealthResponse | null;
  isChecking: boolean;
  error: string | null;
  onRefresh: () => void;
}

export function AppHeader({
  health,
  isChecking,
  error,
  onRefresh,
}: AppHeaderProps) {
  const isApiHealthy = !error && health?.status === "ok";
  const isDbConnected = !error && health?.database === "connected";

  return (
    <header className="relative overflow-hidden rounded-3xl border border-zinc-800/90 bg-gradient-to-br from-zinc-900/95 via-zinc-900/75 to-zinc-950 p-6 shadow-2xl sm:p-8">
      <div className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-emerald-500/10 blur-3xl" />

      <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-xs font-medium tracking-wide text-emerald-300">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            RidePulse • Cut 1
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Find your pack. Ride your kind of road.
          </h1>

          <p className="max-w-xl text-sm text-zinc-400">
            Sign in with Google, tune your two-level riding preferences, and explore
            routes matched to your terrain, pace, and distance.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-zinc-800 bg-zinc-950/85 px-4 py-3 text-xs backdrop-blur">
          <div className="flex items-center gap-2">
            <span
              className={`h-2 w-2 rounded-full ${
                isChecking
                  ? "animate-pulse bg-amber-400"
                  : isApiHealthy
                    ? "bg-emerald-400"
                    : "bg-rose-400"
              }`}
            />
            <div>
              <div className="text-[11px] uppercase tracking-wider text-zinc-500">
                Spring Boot API
              </div>
              <div
                className={`font-semibold ${
                  error
                    ? "text-rose-400"
                    : isApiHealthy
                      ? "text-emerald-300"
                      : "text-zinc-300"
                }`}
              >
                {isChecking ? "Checking..." : error ? "Unreachable" : health?.status ?? "Unknown"}
              </div>
            </div>
          </div>

          <div className="h-7 w-px bg-zinc-800" />

          <div>
            <div className="text-[11px] uppercase tracking-wider text-zinc-500">
              Supabase DB
            </div>
            <div
              className={`font-semibold ${
                isDbConnected ? "text-emerald-300" : "text-amber-300"
              }`}
            >
              {isChecking
                ? "Checking..."
                : error
                  ? "Offline"
                  : health?.database ?? "Unknown"}
            </div>
          </div>

          <button
            type="button"
            onClick={onRefresh}
            disabled={isChecking}
            className="ml-auto rounded-xl border border-zinc-700/80 bg-zinc-900 px-3 py-1.5 font-medium text-zinc-200 transition hover:border-zinc-600 hover:bg-zinc-800 disabled:opacity-50"
          >
            {isChecking ? "..." : "Ping"}
          </button>
        </div>
      </div>

      <div className="relative mt-4 flex flex-wrap items-center gap-2 border-t border-zinc-800/70 pt-3 text-[11px] text-zinc-500">
        <span>Connected endpoint:</span>
        <code className="rounded bg-zinc-900 px-1.5 py-0.5 font-mono text-zinc-300">
          {ENV.API_BASE_URL}
        </code>
      </div>
    </header>
  );
}
