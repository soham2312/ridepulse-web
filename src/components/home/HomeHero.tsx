"use client";

import {
  Bike,
  CalendarClock,
  CheckCircle2,
  Eye,
  Flame,
  LogIn,
  Plus,
  Route,
  Settings2,
  Sparkles,
  UserPlus,
} from "lucide-react";
import Link from "next/link";
import type { RiderProfile } from "@/types/rider";

export interface TripTelemetryCounts {
  ongoing: number;
  upcoming: number;
  completed: number;
  totalKm: number;
}

export interface HomeHeroProps {
  rider: RiderProfile | null;
  counts: TripTelemetryCounts;
  isLoading?: boolean;
  onOpenPostRide?: () => void;
}

export function HomeHero({
  rider,
  counts,
  isLoading = false,
  onOpenPostRide,
}: HomeHeroProps) {
  return (
    <section className="relative overflow-hidden rounded-3xl border border-white/[0.09] bg-gradient-to-br from-[#131724] via-[#0e111a] to-[#080a10] p-6 shadow-2xl sm:p-9">
      <div className="pointer-events-none absolute -top-28 -right-20 h-80 w-80 rounded-full bg-orange-500/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-20 h-72 w-72 rounded-full bg-emerald-500/10 blur-3xl" />

      <div className="relative flex flex-col gap-7 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-2xl space-y-3.5">
          {rider ? (
            <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1 text-xs font-semibold text-emerald-300">
              <Sparkles className="h-3.5 w-3.5" />
              <span>
                Welcome back, @{rider.username} • {rider.preferences.length} style
                tags active
              </span>
            </div>
          ) : (
            <div className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.04] px-3.5 py-1 text-xs font-medium text-slate-300">
              <Eye className="h-3.5 w-3.5 text-orange-400" />
              <span>Guest Read-Only Preview • Sign in to build your Ride DNA</span>
            </div>
          )}

          <h1 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-[2.6rem] lg:leading-[1.12]">
            Every twisty ghat, coastal highway &amp; pack expedition in one hub.
          </h1>

          <p className="text-sm leading-relaxed text-slate-400 sm:text-base">
            Track live ongoing expeditions, scout upcoming weekend runs, and explore
            completed routes matched to your terrain, distance, and riding pace.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            {rider ? (
              <>
                <button
                  type="button"
                  onClick={onOpenPostRide}
                  className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-orange-500 to-amber-500 px-5 py-2.5 text-sm font-semibold text-zinc-950 shadow-lg shadow-orange-500/20 transition hover:brightness-110"
                >
                  <Plus className="h-4 w-4 stroke-[2.5]" />
                  <span>Post a Trip</span>
                </button>
                <Link
                  href="/profile?edit=1"
                  className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-white/[0.04] px-5 py-2.5 text-sm font-semibold text-white transition hover:border-white/25 hover:bg-white/[0.09]"
                >
                  <Settings2 className="h-4 w-4" />
                  <span>Edit Profile &amp; Avatar</span>
                </Link>
              </>
            ) : (
              <>
                <Link
                  href="/signup"
                  className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-orange-500 to-amber-500 px-5 py-2.5 text-sm font-semibold text-zinc-950 shadow-lg shadow-orange-500/20 transition hover:brightness-110"
                >
                  <UserPlus className="h-4 w-4" />
                  <span>Create Rider Account</span>
                </Link>
                <Link
                  href="/login"
                  className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-white/[0.04] px-5 py-2.5 text-sm font-semibold text-white transition hover:border-white/25 hover:bg-white/[0.09]"
                >
                  <LogIn className="h-4 w-4" />
                  <span>Rider Log In</span>
                </Link>
              </>
            )}
          </div>
        </div>

        {/* Pack Telemetry Grid */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:w-[340px] lg:grid-cols-2">
          <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.07] p-4">
            <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-300">
              <Flame className="h-3.5 w-3.5" />
              <span>Ongoing</span>
            </div>
            <div className="mt-1.5 font-mono text-2xl font-bold text-white">
              {isLoading ? (
                <span className="inline-block h-7 w-10 animate-pulse rounded-lg bg-white/10" />
              ) : (
                counts.ongoing
              )}
            </div>
            <div className="text-[11px] text-slate-400">Live on road</div>
          </div>

          <div className="rounded-2xl border border-orange-500/25 bg-orange-500/[0.07] p-4">
            <div className="flex items-center gap-1.5 text-xs font-medium text-orange-300">
              <CalendarClock className="h-3.5 w-3.5" />
              <span>Upcoming</span>
            </div>
            <div className="mt-1.5 font-mono text-2xl font-bold text-white">
              {isLoading ? (
                <span className="inline-block h-7 w-10 animate-pulse rounded-lg bg-white/10" />
              ) : (
                counts.upcoming
              )}
            </div>
            <div className="text-[11px] text-slate-400">Open routes</div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-300">
              <CheckCircle2 className="h-3.5 w-3.5 text-sky-400" />
              <span>Completed</span>
            </div>
            <div className="mt-1.5 font-mono text-2xl font-bold text-white">
              {isLoading ? (
                <span className="inline-block h-7 w-10 animate-pulse rounded-lg bg-white/10" />
              ) : (
                counts.completed
              )}
            </div>
            <div className="text-[11px] text-slate-400">Logged trips</div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-300">
              {rider?.bikeModel ? (
                <Bike className="h-3.5 w-3.5 text-amber-400" />
              ) : (
                <Route className="h-3.5 w-3.5 text-amber-400" />
              )}
              <span>Total KMs</span>
            </div>
            <div className="mt-1.5 font-mono text-2xl font-bold text-white">
              {isLoading ? (
                <span className="inline-block h-7 w-16 animate-pulse rounded-lg bg-white/10" />
              ) : (
                counts.totalKm.toLocaleString()
              )}
            </div>
            <div className="text-[11px] text-slate-400">Mapped tarmac</div>
          </div>
        </div>
      </div>
    </section>
  );
}
