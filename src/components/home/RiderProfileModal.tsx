"use client";

import { Bike, Calendar, Compass, MapPin, X, ZoomIn } from "lucide-react";
import { useMemo, useState } from "react";
import { useGetRidesQuery } from "@/api/rides.api";
import { AvatarLightboxModal } from "@/components/profile/AvatarLightboxModal";
import type { RideParticipant } from "@/types/ride";

export interface RiderProfileModalProps {
  participant: RideParticipant | null;
  onClose: () => void;
}

export function RiderProfileModal({
  participant,
  onClose,
}: RiderProfileModalProps) {
  const [isAvatarEnlarged, setIsAvatarEnlarged] = useState<boolean>(false);
  const { data: allRides = [] } = useGetRidesQuery(
    { status: "all" },
    { skip: !participant }
  );

  const hostedRides = useMemo(() => {
    if (!participant) return [];
    return allRides.filter((r) => r.creatorId === participant.riderId);
  }, [allRides, participant]);

  if (!participant) return null;

  const displayName = participant.displayName || `@${participant.username}`;
  const initials = displayName.slice(0, 2).toUpperCase();

  return (
    <>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${displayName} profile`}
        onClick={onClose}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="relative w-full max-w-md space-y-5 rounded-3xl border border-white/15 bg-[#0f1118] p-6 shadow-2xl"
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Close rider profile"
            className="absolute top-4 right-4 rounded-xl border border-white/12 bg-white/[0.05] p-2 text-slate-300 transition hover:bg-white/[0.12] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="flex items-center gap-4 pr-8">
            <button
              type="button"
              onClick={() => setIsAvatarEnlarged(true)}
              title="Click to enlarge avatar"
              className="group relative shrink-0 rounded-full focus:outline-none"
            >
              {participant.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={participant.avatarUrl}
                  alt={displayName}
                  className="h-16 w-16 rounded-full border-2 border-orange-400/60 object-cover transition group-hover:brightness-90"
                />
              ) : (
                <div className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-orange-400/50 bg-orange-500/15 font-display text-xl font-bold text-orange-300">
                  {initials}
                </div>
              )}
              <span className="absolute right-0 bottom-0 flex h-5 w-5 items-center justify-center rounded-full border border-white/20 bg-[#090b10] text-slate-200 opacity-0 transition group-hover:opacity-100">
                <ZoomIn className="h-3 w-3" />
              </span>
            </button>

            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="truncate font-display text-lg font-bold text-white">
                  {displayName}
                </h3>
                {participant.role === "host" ? (
                  <span className="rounded-full border border-orange-500/35 bg-orange-500/15 px-2 py-0.5 text-[10px] font-bold uppercase text-orange-300">
                    Host
                  </span>
                ) : null}
              </div>
              <div className="font-mono text-xs text-emerald-300">
                @{participant.username}
              </div>
            </div>
          </div>

          <div className="space-y-2 rounded-2xl border border-white/[0.07] bg-[#090b10] p-4 text-xs text-slate-300">
            <div className="flex items-center gap-2">
              <Bike className="h-4 w-4 shrink-0 text-orange-400" />
              <span>{participant.bikeModel || "Motorcycle not listed"}</span>
            </div>
            <div className="flex items-center gap-2 text-slate-400">
              <Calendar className="h-4 w-4 shrink-0 text-slate-500" />
              <span>
                Joined trip on{" "}
                {new Date(participant.joinedAt).toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })}
              </span>
            </div>
          </div>

          {hostedRides.length > 0 ? (
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                <Compass className="h-3.5 w-3.5 text-orange-400" />
                <span>Hosted Rides ({hostedRides.length})</span>
              </div>
              <ul className="max-h-40 space-y-2 overflow-y-auto pr-1">
                {hostedRides.map((r) => (
                  <li
                    key={r.id}
                    className="rounded-xl border border-white/[0.06] bg-[#11141e] p-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-semibold text-white">
                        {r.title}
                      </span>
                      <span className="shrink-0 rounded bg-white/[0.07] px-1.5 py-0.5 text-[10px] uppercase text-slate-300">
                        {r.status === "active"
                          ? "Ongoing"
                          : r.status === "planned"
                            ? "Upcoming"
                            : "Completed"}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center gap-1 text-[11px] text-slate-400">
                      <MapPin className="h-3 w-3 shrink-0 text-slate-500" />
                      <span className="truncate">
                        {r.routeSummary || "Route TBD"}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </div>

      <AvatarLightboxModal
        isOpen={isAvatarEnlarged}
        avatarUrl={participant.avatarUrl}
        displayName={displayName}
        username={participant.username}
        onClose={() => setIsAvatarEnlarged(false)}
      />
    </>
  );
}
