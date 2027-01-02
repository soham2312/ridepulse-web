"use client";

import {
  Calendar,
  CheckCircle2,
  Gauge,
  MapPin,
  Sparkles,
  Users,
} from "lucide-react";
import Link from "next/link";
import { rememberRiderIds } from "@/lib/riderDirectory";
import type { RideSummary } from "@/types/ride";

export interface RideCardProps {
  ride: RideSummary;
  currentRiderId?: number | null;
  activeOptionCode: string;
  riderOptionCodes: ReadonlySet<string>;
  onSelectTag: (optionCode: string) => void;
  onOpenDetail: (rideId: number) => void;
}

const STATUS_CONFIG: Record<
  string,
  {
    label: string;
    pillClass: string;
    barClass: string;
    pulse?: boolean;
  }
> = {
  active: {
    label: "Ongoing Now",
    pillClass: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
    barClass: "from-emerald-400 via-teal-400 to-emerald-500",
    pulse: true,
  },
  planned: {
    label: "Upcoming",
    pillClass: "border-orange-500/40 bg-orange-500/15 text-orange-300",
    barClass: "from-orange-500 via-amber-400 to-orange-500",
  },
  completed: {
    label: "Completed",
    pillClass: "border-slate-600/50 bg-slate-800/80 text-slate-300",
    barClass: "from-slate-600 via-slate-500 to-slate-700",
  },
};

function formatRideDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function RideCard({
  ride,
  currentRiderId = null,
  activeOptionCode,
  riderOptionCodes,
  onSelectTag,
  onOpenDetail,
}: RideCardProps) {
  const isHost = Boolean(currentRiderId && currentRiderId === ride.creatorId);
  const statusMeta = STATUS_CONFIG[ride.status] ?? {
    label: ride.status,
    pillClass: "border-slate-600/50 bg-slate-800/80 text-slate-300",
    barClass: "from-slate-600 via-slate-500 to-slate-700",
  };

  const matchedCount =
    riderOptionCodes.size > 0
      ? ride.tags.filter((t) => riderOptionCodes.has(t)).length
      : 0;

  return (
    <article
      onClick={() => onOpenDetail(ride.id)}
      onKeyDown={(e) => {
        if (
          e.target === e.currentTarget &&
          (e.key === "Enter" || e.key === " ")
        ) {
          e.preventDefault();
          onOpenDetail(ride.id);
        }
      }}
      tabIndex={0}
      className="group relative flex cursor-pointer flex-col justify-between overflow-hidden rounded-3xl border border-white/[0.08] bg-[#0f1118]/95 p-6 shadow-xl transition duration-200 hover:-translate-y-0.5 hover:border-white/20 focus:outline-none focus-visible:border-orange-400/70"
    >
      {/* Top Status Accent Stripe */}
      <div
        className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${statusMeta.barClass}`}
      />

      <div className="space-y-3.5">
        {/* Status Pill + Date + Match Badge */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${statusMeta.pillClass}`}
            >
              {statusMeta.pulse ? (
                <span className="h-1.5 w-1.5 animate-ping rounded-full bg-emerald-400" />
              ) : null}
              {statusMeta.label}
            </span>

            <span className="inline-flex items-center gap-1 font-mono text-xs text-slate-400">
              <Calendar className="h-3.5 w-3.5 text-slate-500" />
              {formatRideDate(ride.startTime)}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {ride.hostedByFriend ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-sky-500/35 bg-sky-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-sky-300">
                <Users className="h-3 w-3" />
                Friend Host
              </span>
            ) : null}
            {(ride.joinedFriendCount ?? 0) > 0 ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-sky-500/35 bg-sky-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-sky-200">
                <Users className="h-3 w-3" />
                {ride.joinedFriendUsernames && ride.joinedFriendUsernames[0]
                  ? (ride.joinedFriendCount ?? 0) > 1
                    ? `@${ride.joinedFriendUsernames[0]} +${
                        (ride.joinedFriendCount ?? 1) - 1
                      } friend${(ride.joinedFriendCount ?? 1) - 1 === 1 ? "" : "s"}`
                    : `@${ride.joinedFriendUsernames[0]} going`
                  : `${ride.joinedFriendCount} friend${
                      ride.joinedFriendCount === 1 ? "" : "s"
                    } going`}
              </span>
            ) : null}
            {matchedCount > 0 ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                <Sparkles className="h-3 w-3" />
                {matchedCount} DNA match{matchedCount === 1 ? "" : "es"}
              </span>
            ) : null}
          </div>
        </div>

        {/* Title & Distance Telemetry */}
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-display text-lg font-bold leading-snug text-white transition group-hover:text-orange-300">
            {ride.title}
          </h3>

          {ride.distanceKm ? (
            <span className="shrink-0 rounded-xl border border-white/10 bg-[#171b26] px-2.5 py-1 font-mono text-xs font-bold text-white">
              {ride.distanceKm.toLocaleString()} KM
            </span>
          ) : null}
        </div>

        {/* Route Path & Style */}
        <div className="flex flex-wrap items-center gap-3 text-xs">
          {ride.routeSummary ? (
            <span className="inline-flex items-center gap-1.5 font-mono text-emerald-300/95">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
              {ride.routeSummary}
            </span>
          ) : null}

          <span className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[11px] font-medium capitalize text-slate-300">
            <Gauge className="h-3 w-3 text-orange-400" />
            {ride.rideStyle} pace
          </span>
        </div>

        {ride.description ? (
          <p className="text-xs leading-relaxed text-slate-400 sm:text-sm">
            {ride.description}
          </p>
        ) : null}

        {/* Roster & Stops Telemetry + Detail Trigger */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
          <div className="flex flex-wrap items-center gap-3 text-slate-400">
            <Link
              href={`/riders/${encodeURIComponent(ride.hostUsername)}`}
              onClick={(e) => {
                e.stopPropagation();
                rememberRiderIds([
                  { username: ride.hostUsername, riderId: ride.creatorId },
                ]);
              }}
              className="font-mono text-slate-300 transition hover:text-orange-300"
              title={`View @${ride.hostUsername}'s rider profile`}
            >
              @{ride.hostUsername}
            </Link>
            <span className="inline-flex items-center gap-1 font-mono">
              <Users className="h-3.5 w-3.5 text-slate-500" />
              {ride.participantCount}
              {ride.maxRiders ? `/${ride.maxRiders}` : ""} riders
            </span>
            <span className="font-mono text-slate-500">
              {ride.stopCount} stop{ride.stopCount === 1 ? "" : "s"}
            </span>
            {isHost ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-orange-500/35 bg-orange-500/15 px-2 py-0.5 text-[11px] font-semibold text-orange-300">
                (Host)
              </span>
            ) : ride.joinedByMe ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">
                <CheckCircle2 className="h-3 w-3" />
                Joined
              </span>
            ) : null}
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenDetail(ride.id);
            }}
            className="rounded-xl border border-white/12 bg-white/[0.05] px-3 py-1.5 text-xs font-semibold text-white transition hover:border-orange-400/50 hover:bg-white/[0.1]"
          >
            {ride.status === "planned"
              ? ride.joinedByMe
                ? "View Stops & Roster"
                : "View & Join"
              : "View Stops"}
          </button>
        </div>
      </div>

      {/* Preference Tags */}
      {ride.tags.length > 0 ? (
        <div className="mt-5 flex flex-wrap gap-1.5 border-t border-white/[0.06] pt-3.5">
          {ride.tags.map((tag) => {
            const isSelected = activeOptionCode === tag;
            const isRiderMatch = riderOptionCodes.has(tag);

            return (
              <button
                key={tag}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectTag(isSelected ? "" : tag);
                }}
                className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] transition ${
                  isSelected
                    ? "border-orange-400 bg-orange-500/20 text-orange-200"
                    : isRiderMatch
                      ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-300 hover:border-emerald-400"
                      : "border-white/[0.08] bg-[#141824] text-slate-400 hover:border-white/20 hover:text-slate-200"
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
}
