"use client";

import {
  Bike,
  Calendar,
  CheckCircle2,
  Loader2,
  MapPin,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { extractApiErrorMessage } from "@/api/client";
import {
  useGetRideDetailQuery,
  useJoinRideMutation,
  useLeaveRideMutation,
} from "@/api/rides.api";
import { RiderProfileModal } from "@/components/home/RiderProfileModal";
import { useAuthSession } from "@/hooks/useAuthSession";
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
  const router = useRouter();
  const { rider, notify } = useAuthSession();
  const [selectedParticipant, setSelectedParticipant] =
    useState<RideParticipant | null>(null);
  const { data, isLoading, isError } = useGetRideDetailQuery(rideId);
  const [joinRide, { isLoading: isJoining }] = useJoinRideMutation();
  const [leaveRide, { isLoading: isLeaving }] = useLeaveRideMutation();

  const handleJoin = async () => {
    try {
      await joinRide(rideId).unwrap();
      notify({ kind: "success", text: "You joined the ride! See you at meetup." });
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

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Trip details"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-white/12 bg-[#0f1118] p-6 shadow-2xl sm:p-7">
        <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] pb-4">
          <div>
            <div className="text-xs font-medium text-slate-400">
              Trip Roster &amp; Planned Stops
            </div>
            <h2 className="mt-1 font-display text-xl font-bold text-white">
              {ride ? ride.title : "Loading trip..."}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
            aria-label="Close trip details"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="h-7 w-7 animate-spin text-orange-400" />
          </div>
        ) : isError || !data || !ride ? (
          <div className="py-12 text-center text-sm text-rose-300">
            Could not load trip details. Please close and try again.
          </div>
        ) : (
          <div className="mt-5 space-y-6">
            {/* Summary Info */}
            <div className="space-y-2 rounded-2xl border border-white/[0.08] bg-[#0a0c12] p-4">
              {ride.routeSummary ? (
                <div className="flex items-center gap-2 font-mono text-xs text-emerald-300">
                  <MapPin className="h-3.5 w-3.5 text-emerald-400" />
                  <span>{ride.routeSummary}</span>
                </div>
              ) : null}
              {ride.description ? (
                <p className="text-xs leading-relaxed text-slate-300 sm:text-sm">
                  {ride.description}
                </p>
              ) : null}
              <div className="flex flex-wrap items-center gap-4 pt-1 font-mono text-xs text-slate-400">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5" />
                  {new Date(ride.startTime).toLocaleString()}
                </span>
                {ride.distanceKm ? <span>{ride.distanceKm} KM</span> : null}
                <span>
                  {ride.participantCount}
                  {ride.maxRiders ? ` / ${ride.maxRiders}` : ""} riders
                </span>
              </div>
            </div>

            {/* Ordered Planned Stops */}
            <div className="space-y-3">
              <h3 className="flex items-center gap-2 text-sm font-bold text-white">
                <MapPin className="h-4 w-4 text-orange-400" />
                <span>Planned Stops ({data.stops.length})</span>
              </h3>

              {data.stops.length === 0 ? (
                <p className="rounded-2xl border border-white/[0.06] bg-[#0a0c12] p-4 text-xs text-slate-400">
                  No intermediate stops added yet.
                </p>
              ) : (
                <ol className="space-y-2">
                  {data.stops.map((stop) => (
                    <li
                      key={stop.id}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-white/[0.07] bg-[#0a0c12] px-4 py-3"
                    >
                      <div className="flex items-center gap-3">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/10 font-mono text-xs font-bold text-white">
                          {stop.orderIndex}
                        </span>
                        <div>
                          <div className="text-sm font-semibold text-white">
                            {stop.name}
                          </div>
                          {stop.plannedArrival ? (
                            <div className="font-mono text-[11px] text-slate-400">
                              ETA:{" "}
                              {new Date(stop.plannedArrival).toLocaleTimeString(
                                [],
                                { hour: "2-digit", minute: "2-digit" }
                              )}
                            </div>
                          ) : null}
                        </div>
                      </div>

                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                          STOP_BADGE[stop.stopType] ??
                          "border-white/10 bg-white/5 text-slate-300"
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
                {data.participants.map((p) => (
                  <button
                    key={p.riderId}
                    type="button"
                    onClick={() => {
                      if (
                        rider &&
                        (rider.id === p.riderId ||
                          rider.username === p.username)
                      ) {
                        onClose();
                        router.push("/profile");
                      } else {
                        setSelectedParticipant(p);
                      }
                    }}
                    className="flex items-center gap-3 rounded-2xl border border-white/[0.07] bg-[#0a0c12] p-3 text-left transition hover:border-orange-400/50 hover:bg-[#121622]"
                  >
                    {p.avatarUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={p.avatarUrl}
                        alt={p.username}
                        className="h-9 w-9 rounded-full border border-white/15 object-cover"
                      />
                    ) : (
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-orange-500/20 font-mono text-xs font-bold text-orange-300">
                        {p.username.slice(0, 2).toUpperCase()}
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate font-mono text-xs font-semibold text-white">
                          @{p.username}
                        </span>
                        {p.role === "host" ? (
                          <span className="rounded bg-orange-500/20 px-1.5 py-0.5 text-[10px] font-bold uppercase text-orange-300">
                            Host
                          </span>
                        ) : null}
                      </div>
                      <div className="flex items-center gap-1 truncate text-[11px] text-slate-400">
                        <Bike className="h-3 w-3 shrink-0" />
                        <span>{p.bikeModel || "Motorcycle"}</span>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Footer Join / Leave Action */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] pt-4">
              {!canJoinOrLeave ? (
                <span className="text-xs text-slate-400">
                  {ride.status === "active"
                    ? "This trip is currently underway — joining is closed."
                    : "This trip has already been completed."}
                </span>
              ) : !rider ? (
                <Link
                  href="/login"
                  className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2 text-xs font-bold text-zinc-950 hover:bg-orange-400"
                >
                  Log In with Google to Join Trip
                </Link>
              ) : isHost ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" />
                  You are hosting this trip
                </span>
              ) : ride.joinedByMe ? (
                <button
                  type="button"
                  disabled={isLeaving}
                  onClick={() => void handleLeave()}
                  className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-2 text-xs font-bold text-rose-200 transition hover:bg-rose-500/25 disabled:opacity-50"
                >
                  {isLeaving ? "Leaving..." : "Leave Ride"}
                </button>
              ) : (
                <button
                  type="button"
                  disabled={isJoining}
                  onClick={() => void handleJoin()}
                  className="rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 px-5 py-2.5 text-xs font-bold text-zinc-950 shadow-lg shadow-orange-500/20 transition hover:brightness-110 disabled:opacity-50"
                >
                  {isJoining ? "Joining..." : "Join This Ride"}
                </button>
              )}

              <button
                type="button"
                onClick={onClose}
                className="ml-auto rounded-xl border border-white/12 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-white/[0.06]"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </div>

      <RiderProfileModal
        participant={selectedParticipant}
        onClose={() => setSelectedParticipant(null)}
      />
    </div>
  );
}
