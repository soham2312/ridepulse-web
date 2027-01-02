"use client";

import {
  ArrowUpRight,
  Bike,
  Calendar,
  CheckCircle2,
  Flag,
  Loader2,
  MapPin,
  Pencil,
  Phone,
  Play,
  Send,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState, type MouseEvent } from "react";
import { extractApiErrorMessage } from "@/api/client";
import {
  useGetRideDetailQuery,
  useJoinRideMutation,
  useLeaveRideMutation,
  useStartRideMutation,
} from "@/api/rides.api";
import { InviteFriendsModal } from "@/components/friends/InviteFriendsModal";
import { CompleteRideModal } from "@/components/home/CompleteRideModal";
import { EditRideModal } from "@/components/home/EditRideModal";
import { RiderProfileModal } from "@/components/home/RiderProfileModal";
import { TripChangeBanner } from "@/components/home/TripChangeBanner";
import { ModalPortal } from "@/components/ui/ModalPortal";
import { useAuthSession } from "@/hooks/useAuthSession";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import { rememberRiderIds } from "@/lib/riderDirectory";
import type { RideParticipant } from "@/types/ride";

export interface TripDetailModalProps {
  rideId: number;
  onClose: () => void;
}

const STOP_BADGE: Record<string, string> = {
  meetup: "border-orange-500/40 bg-orange-500/15 text-orange-300",
  fuel: "border-amber-500/40 bg-amber-500/15 text-amber-300",
  food: "border-sky-500/40 bg-sky-500/15 text-sky-300",
  viewpoint: "border-purple-500/40 bg-purple-500/15 text-purple-300",
  destination: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
};

export function TripDetailModal({ rideId, onClose }: TripDetailModalProps) {
  useBodyScrollLock(true);

  const { rider, notify } = useAuthSession();
  const [selectedParticipant, setSelectedParticipant] =
    useState<RideParticipant | null>(null);
  const [isEditingRide, setIsEditingRide] = useState<boolean>(false);
  const [isInvitingFriends, setIsInvitingFriends] = useState<boolean>(false);
  const [isCompletingRide, setIsCompletingRide] = useState<boolean>(false);

  const { data, isLoading, isError } = useGetRideDetailQuery(rideId);
  const alreadyJoinedIds = useMemo(
    () => new Set((data?.participants ?? []).map((p) => p.riderId)),
    [data?.participants]
  );
  const [joinRide, { isLoading: isJoining }] = useJoinRideMutation();
  const [leaveRide, { isLoading: isLeaving }] = useLeaveRideMutation();
  const [startRide, { isLoading: isStarting }] = useStartRideMutation();

  const handleStartRide = async () => {
    try {
      await startRide(rideId).unwrap();
      notify({
        kind: "success",
        text: "Ride is now ongoing! Live rollout alert sent to the pack.",
      });
    } catch (err) {
      notify({
        kind: "error",
        text: extractApiErrorMessage(err, "Could not start this ride."),
      });
    }
  };

  const handleJoin = async () => {
    try {
      await joinRide(rideId).unwrap();
      notify({
        kind: "success",
        text: "You joined the ride! Trip change notifications are now active.",
      });
    } catch (err) {
      notify({
        kind: "error",
        text: extractApiErrorMessage(err, "Could not join this ride."),
      });
    }
  };

  const handleLeave = async () => {
    try {
      await leaveRide(rideId).unwrap();
      notify({ kind: "info", text: "You left the ride." });
    } catch (err) {
      notify({
        kind: "error",
        text: extractApiErrorMessage(err, "Could not leave this ride."),
      });
    }
  };

  const ride = data?.ride;
  const isHost = Boolean(rider && ride && rider.id === ride.creatorId);
  const canJoinOrLeave = ride && ride.status === "planned";
  const canHostEdit =
    isHost && ride && (ride.status === "planned" || ride.status === "active");
  const canInviteFriends =
    Boolean(rider) &&
    ride &&
    (ride.status === "planned" || ride.status === "active");
  const latestChange = data?.latestChange ?? null;

  return (
    <ModalPortal>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Trip details"
        onClick={onClose}
        className="fixed inset-0 z-[60] flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4 md:p-6"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="rp-safe-pb flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl border border-white/12 bg-[#0f1118] shadow-2xl sm:max-h-[86dvh] sm:max-w-2xl sm:rounded-3xl sm:pb-0 lg:max-w-3xl"
        >
          {/* Mobile bottom-sheet grab handle */}
          <div className="flex justify-center pt-2.5 sm:hidden">
            <span className="h-1 w-10 rounded-full bg-white/20" />
          </div>

          {/* Fixed Header */}
          <div className="flex shrink-0 items-start justify-between gap-3 border-b border-white/[0.08] px-4 pt-4 pb-3.5 sm:px-7 sm:pt-6 sm:pb-4">
            <div className="min-w-0">
              <div className="text-xs font-medium text-slate-400">
                Trip Roster &amp; Planned Stops
              </div>
              <h2 className="mt-1 break-words font-display text-lg font-bold text-white sm:text-xl">
                {ride ? ride.title : "Loading trip..."}
              </h2>
            </div>

            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              {canInviteFriends ? (
                <button
                  type="button"
                  onClick={() => setIsInvitingFriends(true)}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-sky-500/40 bg-sky-500/15 px-2.5 py-1.5 text-xs font-bold text-sky-300 transition hover:bg-sky-500/25 sm:px-3"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Invite Friends</span>
                  <span className="sm:hidden">Invite</span>
                </button>
              ) : null}
              {canHostEdit ? (
                <button
                  type="button"
                  onClick={() => setIsEditingRide(true)}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-orange-500/40 bg-orange-500/15 px-2.5 py-1.5 text-xs font-bold text-orange-300 transition hover:bg-orange-500/25 sm:px-3"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Edit &amp; Notify Pack</span>
                  <span className="sm:hidden">Edit</span>
                </button>
              ) : null}
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
                aria-label="Close trip details"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Contained Scrollable Card Body */}
          {isLoading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="h-7 w-7 animate-spin text-orange-400" />
            </div>
          ) : isError || !data || !ride ? (
            <div className="px-6 py-12 text-center text-sm text-rose-300">
              Could not load trip details. Please close and try again.
            </div>
          ) : (
            <>
              <div className="rp-scroll-thin min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-4 py-4 sm:space-y-6 sm:px-7 sm:py-5">
                {/* Summary Info */}
                <div className="space-y-2 rounded-2xl border border-white/[0.08] bg-[#0a0c12] p-3.5 sm:p-4">
                  {ride.routeSummary ? (
                    <div className="flex items-start gap-2 font-mono text-xs text-emerald-300">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                      <span className="break-words">{ride.routeSummary}</span>
                    </div>
                  ) : null}
                  {ride.description ? (
                    <p className="break-words text-xs leading-relaxed text-slate-300 sm:text-sm">
                      {ride.description}
                    </p>
                  ) : null}
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 font-mono text-xs text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 shrink-0" />
                      {new Date(ride.startTime).toLocaleString()}
                    </span>
                    {ride.distanceKm ? <span>{ride.distanceKm} KM</span> : null}
                    <span>
                      {ride.participantCount}
                      {ride.maxRiders ? `/${ride.maxRiders}` : ""} riders
                    </span>
                    {data.hostPhone && (ride.joinedByMe || isHost) ? (
                      <a
                        href={`tel:${data.hostPhone}`}
                        className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300 hover:bg-emerald-500/20"
                      >
                        <Phone className="h-3 w-3" />
                        <span>Host: {data.hostPhone}</span>
                      </a>
                    ) : null}
                  </div>
                </div>

                {/* Host Roll-Call & Rider Agreement Banner */}
                {latestChange ? (
                  <TripChangeBanner
                    rideId={rideId}
                    isHost={isHost}
                    hostPhone={data.hostPhone ?? null}
                    latestChange={latestChange}
                  />
                ) : null}

                {/* Planned Stops Timeline */}
                <div className="space-y-3">
                  <h3 className="flex items-center gap-2 text-sm font-bold text-white">
                    <MapPin className="h-4 w-4 text-orange-400" />
                    <span>Planned Stops ({data.stops.length})</span>
                  </h3>

                  {data.stops.length === 0 ? (
                    <p className="rounded-2xl border border-white/[0.06] bg-[#0a0c12] p-4 text-xs text-slate-400">
                      No intermediate stops posted yet.
                    </p>
                  ) : (
                    <ol className="space-y-2.5">
                      {data.stops.map((stop, index) => (
                        <li
                          key={stop.id}
                          className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-white/[0.07] bg-[#0a0c12] px-3.5 py-3 sm:px-4"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/[0.08] font-mono text-xs font-bold text-slate-200">
                              {index + 1}
                            </span>
                            <div className="min-w-0">
                              <div className="truncate text-sm font-semibold text-white">
                                {stop.name}
                              </div>
                              {stop.plannedArrival ? (
                                <div className="font-mono text-[11px] text-slate-400">
                                  ETA:{" "}
                                  {new Date(
                                    stop.plannedArrival
                                  ).toLocaleTimeString([], {
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  })}
                                </div>
                              ) : null}
                            </div>
                          </div>

                          <span
                            className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                              STOP_BADGE[stop.stopType] ??
                              "border-white/15 bg-white/5 text-slate-300"
                            }`}
                          >
                            {stop.stopType}
                          </span>
                        </li>
                      ))}
                    </ol>
                  )}
                </div>

                {/* Joined Riders Roster */}
                <div className="space-y-3">
                  <h3 className="flex items-center gap-2 text-sm font-bold text-white">
                    <Users className="h-4 w-4 text-emerald-400" />
                    <span>Pack Roster ({data.participants.length})</span>
                  </h3>

                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {data.participants.map((p) => {
                      const handleParticipantClick = (
                        e: MouseEvent<HTMLAnchorElement>
                      ) => {
                        rememberRiderIds([
                          { username: p.username, riderId: p.riderId },
                        ]);
                        if (
                          e.metaKey ||
                          e.ctrlKey ||
                          e.shiftKey ||
                          e.altKey ||
                          e.button !== 0
                        ) {
                          return;
                        }
                        e.preventDefault();
                        setSelectedParticipant(p);
                      };

                      return (
                        <Link
                          key={p.riderId}
                          href={`/riders/${encodeURIComponent(p.username)}`}
                          onClick={handleParticipantClick}
                          className="group flex items-center gap-3 rounded-2xl border border-white/[0.07] bg-[#0a0c12] p-3 text-left transition hover:border-orange-400/50 hover:bg-[#121622]"
                        >
                          {p.avatarUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={p.avatarUrl}
                              alt={p.username}
                              className="h-9 w-9 shrink-0 rounded-full border border-white/15 object-cover"
                            />
                          ) : (
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-orange-500/20 font-mono text-xs font-bold text-orange-300">
                              {p.username.slice(0, 2).toUpperCase()}
                            </div>
                          )}

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="truncate font-mono text-xs font-semibold text-white group-hover:text-orange-300">
                                @{p.username}
                              </span>
                              {p.role === "host" ? (
                                <span className="shrink-0 rounded bg-orange-500/20 px-1.5 py-0.5 text-[10px] font-bold uppercase text-orange-300">
                                  Host
                                </span>
                              ) : null}
                            </div>
                            <div className="flex items-center gap-1 truncate text-[11px] text-slate-400">
                              <Bike className="h-3 w-3 shrink-0" />
                              <span className="truncate">
                                {p.bikeModel || "Motorcycle"}
                              </span>
                            </div>
                          </div>

                          <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-slate-500 transition group-hover:text-orange-300" />
                        </Link>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Fixed Footer Join / Leave / Host Lifecycle Action */}
              <div className="flex shrink-0 flex-col gap-2.5 border-t border-white/[0.08] px-4 py-3.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:px-7 sm:py-4">
                {isHost && (ride.status === "planned" || ride.status === "active") ? (
                  <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
                    <span className="inline-flex items-center gap-1.5 pr-1 text-xs font-semibold text-emerald-300">
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      <span>You are hosting this trip</span>
                    </span>
                    {ride.status === "planned" ? (
                      <button
                        type="button"
                        disabled={isStarting}
                        onClick={() => void handleStartRide()}
                        className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl border border-orange-400/50 bg-orange-500/15 px-4 py-2 text-xs font-bold text-orange-200 transition hover:bg-orange-500/25 disabled:opacity-50 sm:w-auto"
                      >
                        {isStarting ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Play className="h-3.5 w-3.5 fill-current" />
                        )}
                        <span>Start Ride</span>
                      </button>
                    ) : null}

                    <button
                      type="button"
                      onClick={() => setIsCompletingRide(true)}
                      className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-4 py-2 text-xs font-bold text-zinc-950 shadow shadow-emerald-500/20 transition hover:brightness-110 sm:w-auto"
                    >
                      <Flag className="h-3.5 w-3.5" />
                      <span>Complete Ride</span>
                    </button>
                  </div>
                ) : ride.status === "completed" ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>Trip Completed — logged to pack history</span>
                  </span>
                ) : !canJoinOrLeave ? (
                  <span className="text-xs text-slate-400">
                    {ride.status === "active"
                      ? "This trip is currently underway — joining is closed."
                      : "This trip was cancelled by the host."}
                  </span>
                ) : !rider ? (
                  <Link
                    href="/login"
                    className="inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl bg-orange-500 px-4 py-2 text-xs font-bold text-zinc-950 hover:bg-orange-400 sm:w-auto"
                  >
                    Log In with Google to Join Trip
                  </Link>
                ) : ride.joinedByMe ? (
                  <button
                    type="button"
                    disabled={isLeaving}
                    onClick={() => void handleLeave()}
                    className="min-h-[40px] w-full rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-2 text-xs font-bold text-rose-200 transition hover:bg-rose-500/25 disabled:opacity-50 sm:w-auto"
                  >
                    {isLeaving ? "Leaving..." : "Leave Ride"}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={isJoining}
                    onClick={() => void handleJoin()}
                    className="min-h-[40px] w-full rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 px-5 py-2.5 text-xs font-bold text-zinc-950 shadow-lg shadow-orange-500/20 transition hover:brightness-110 disabled:opacity-50 sm:w-auto"
                  >
                    {isJoining ? "Joining..." : "Join This Ride"}
                  </button>
                )}

                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[40px] w-full rounded-xl border border-white/12 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-white/[0.06] sm:ml-auto sm:w-auto"
                >
                  Close
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      <RiderProfileModal
        participant={selectedParticipant}
        onClose={() => setSelectedParticipant(null)}
      />

      {isEditingRide && data ? (
        <EditRideModal
          detail={data}
          onClose={() => setIsEditingRide(false)}
          onUpdated={() => setIsEditingRide(false)}
        />
      ) : null}

      {isInvitingFriends && ride ? (
        <InviteFriendsModal
          rideId={ride.id}
          rideTitle={ride.title}
          alreadyJoinedRiderIds={alreadyJoinedIds}
          onClose={() => setIsInvitingFriends(false)}
        />
      ) : null}

      {isCompletingRide && ride ? (
        <CompleteRideModal
          ride={ride}
          onClose={() => setIsCompletingRide(false)}
          onCompleted={() => setIsCompletingRide(false)}
        />
      ) : null}
    </ModalPortal>
  );
}
