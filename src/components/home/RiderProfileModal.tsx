"use client";

import {
  ArrowUpRight,
  Bike,
  Calendar,
  Compass,
  Loader2,
  MapPin,
  X,
  ZoomIn,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState, useEffect } from "react";
import { useGetRidesQuery } from "@/api/rides.api";
import { useGetRiderProfileByIdQuery } from "@/api/riders.api";
import { FriendActionButton } from "@/components/friends/FriendActionButton";
import { AvatarLightboxModal } from "@/components/profile/AvatarLightboxModal";
import { ModalPortal } from "@/components/ui/ModalPortal";
import { useAuthSession } from "@/hooks/useAuthSession";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import { rememberRiderIds } from "@/lib/riderDirectory";
import type { RideParticipant } from "@/types/ride";

export interface RiderProfileModalProps {
  participant: RideParticipant | null;
  onClose: () => void;
}

export function RiderProfileModal({
  participant,
  onClose,
}: RiderProfileModalProps) {
  useBodyScrollLock(Boolean(participant));

  const { rider: currentRider } = useAuthSession();
  const isLoggedIn = Boolean(currentRider);
  const [isAvatarEnlarged, setIsAvatarEnlarged] = useState<boolean>(false);

  useEffect(() => {
    if (participant) {
      rememberRiderIds([
        { username: participant.username, riderId: participant.riderId },
      ]);
    }
  }, [participant]);

  const { data: apiProfile, isLoading: isLoadingProfile } =
    useGetRiderProfileByIdQuery(participant?.riderId ?? 0, {
      skip: !participant || !isLoggedIn,
    });

  // Fallback for hosted rides if backend endpoint is still rolling out
  const { data: allRides = [] } = useGetRidesQuery(
    { status: "all" },
    { skip: !participant || !isLoggedIn || Boolean(apiProfile) }
  );

  const riderRides = useMemo(() => {
    if (!participant || !isLoggedIn) return [];
    if (apiProfile) return apiProfile.rides;
    if (currentRider && currentRider.id === participant.riderId) {
      return allRides.filter(
        (r) => r.joinedByMe || r.creatorId === currentRider.id
      );
    }
    return allRides.filter((r) => r.creatorId === participant.riderId);
  }, [participant, isLoggedIn, apiProfile, currentRider, allRides]);

  if (!participant) return null;

  const displayName =
    apiProfile?.displayName ||
    participant.displayName ||
    `@${participant.username}`;
  const avatarUrl = apiProfile?.avatarUrl ?? participant.avatarUrl;
  const bikeModel = apiProfile?.bikeModel ?? participant.bikeModel;
  const initials = displayName.replace(/^@/, "").slice(0, 2).toUpperCase();

  return (
    <ModalPortal>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${displayName} profile`}
        onClick={onClose}
        className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="flex max-h-[82vh] w-full max-w-md flex-col overflow-hidden rounded-3xl border border-white/15 bg-[#0f1118] shadow-2xl"
        >
          {/* Fixed Top Summary Section */}
          <div className="shrink-0 space-y-4 p-6 pb-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-4">
                <button
                  type="button"
                  onClick={() => setIsAvatarEnlarged(true)}
                  title="Click to enlarge avatar"
                  className="group relative shrink-0 rounded-full focus:outline-none"
                >
                  {avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={avatarUrl}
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
                  {isLoggedIn ? (
                    <div className="pt-1">
                      <FriendActionButton
                        targetRiderId={participant.riderId}
                        targetUsername={participant.username}
                        compact
                      />
                    </div>
                  ) : null}
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <Link
                  href={`/riders/${encodeURIComponent(participant.username)}`}
                  onClick={onClose}
                  title="Open full rider profile (or right-click to open in new tab)"
                  className="rounded-xl border border-white/12 bg-white/[0.05] p-2 text-slate-300 transition hover:border-orange-400/50 hover:bg-white/[0.12] hover:text-white"
                >
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close rider profile"
                  className="rounded-xl border border-white/12 bg-white/[0.05] p-2 text-slate-300 transition hover:bg-white/[0.12] hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="space-y-2 rounded-2xl border border-white/[0.07] bg-[#090b10] p-4 text-xs text-slate-300">
              <div className="flex items-center gap-2">
                <Bike className="h-4 w-4 shrink-0 text-orange-400" />
                <span>{bikeModel || "Motorcycle not listed"}</span>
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
          </div>

          {/* Logged-In Only: Full Hosted & Joined Rides List with Contained Scroll */}
          {isLoggedIn ? (
            <div className="flex min-h-0 flex-1 flex-col border-t border-white/[0.07] px-6 pt-4 pb-6">
              <div className="mb-2.5 flex shrink-0 items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  <Compass className="h-3.5 w-3.5 text-orange-400" />
                  <span>Rides ({riderRides.length})</span>
                </div>
                <Link
                  href={`/riders/${encodeURIComponent(participant.username)}`}
                  onClick={onClose}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-orange-300 transition hover:text-orange-200"
                >
                  <span>Full Profile</span>
                  <ArrowUpRight className="h-3 w-3" />
                </Link>
              </div>

              {isLoadingProfile && riderRides.length === 0 ? (
                <div className="flex items-center justify-center py-6">
                  <Loader2 className="h-5 w-5 animate-spin text-orange-400" />
                </div>
              ) : riderRides.length === 0 ? (
                <div className="rounded-xl border border-white/[0.06] bg-[#090b10] p-3.5 text-center text-xs text-slate-400">
                  No trips recorded yet.
                </div>
              ) : (
                <ul className="min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain pr-1">
                  {riderRides.map((r) => (
                    <li
                      key={r.id}
                      className="rounded-xl border border-white/[0.06] bg-[#11141e] p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-xs font-semibold text-white">
                          {r.title}
                        </span>
                        <div className="flex shrink-0 items-center gap-1.5">
                          {r.creatorId === participant.riderId ? (
                            <span className="rounded border border-orange-500/35 bg-orange-500/15 px-1.5 py-0.5 text-[10px] font-bold text-orange-300">
                              (Host)
                            </span>
                          ) : null}
                          <span className="rounded bg-white/[0.07] px-1.5 py-0.5 text-[10px] uppercase text-slate-300">
                            {r.status === "active"
                              ? "Ongoing"
                              : r.status === "planned"
                                ? "Upcoming"
                                : "Completed"}
                          </span>
                        </div>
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
              )}
            </div>
          ) : null}
        </div>
      </div>

      <AvatarLightboxModal
        isOpen={isAvatarEnlarged}
        avatarUrl={avatarUrl}
        displayName={displayName}
        username={participant.username}
        onClose={() => setIsAvatarEnlarged(false)}
      />
    </ModalPortal>
  );
}
