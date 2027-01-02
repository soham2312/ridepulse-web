"use client";

import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  BellRing,
  Bike,
  Calendar,
  Check,
  CheckCircle2,
  Loader2,
  MapPin,
  Pencil,
  Phone,
  PhoneCall,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { useState, type MouseEvent } from "react";
import { extractApiErrorMessage } from "@/api/client";
import { useRespondToNotificationMutation } from "@/api/notifications.api";
import {
  useGetRideDetailQuery,
  useJoinRideMutation,
  useLeaveRideMutation,
} from "@/api/rides.api";
import { EditRideModal } from "@/components/home/EditRideModal";
import { RiderProfileModal } from "@/components/home/RiderProfileModal";
import { ModalPortal } from "@/components/ui/ModalPortal";
import { useAuthSession } from "@/hooks/useAuthSession";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import type { FieldChange } from "@/types/notification";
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

function formatChangeVal(chg: FieldChange, val: string | null): string {
  if (!val) return "Unset";
  if (chg.field === "startTime") {
    const d = new Date(val);
    if (!Number.isNaN(d.getTime())) {
      return d.toLocaleString([], {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    }
  }
  return val;
}

export function TripDetailModal({ rideId, onClose }: TripDetailModalProps) {
  useBodyScrollLock(true);

  const { rider, notify } = useAuthSession();
  const [selectedParticipant, setSelectedParticipant] =
    useState<RideParticipant | null>(null);
  const [isEditingRide, setIsEditingRide] = useState<boolean>(false);
  const [showCallbackForm, setShowCallbackForm] = useState<boolean>(false);
  const [callbackPhone, setCallbackPhone] = useState<string>("");
  const [callbackNote, setCallbackNote] = useState<string>("");

  const { data, isLoading, isError } = useGetRideDetailQuery(rideId);
  const [joinRide, { isLoading: isJoining }] = useJoinRideMutation();
  const [leaveRide, { isLoading: isLeaving }] = useLeaveRideMutation();
  const [respondToNotification, { isLoading: isResponding }] =
    useRespondToNotificationMutation();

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

  const handleAgreeInModal = async (notificationId: number) => {
    try {
      await respondToNotification({
        notificationId,
        rideId,
        action: "AGREE",
      }).unwrap();
      setShowCallbackForm(false);
      notify({
        kind: "success",
        text: "Confirmed agreement to the updated trip details.",
      });
    } catch (err) {
      notify({
        kind: "error",
        text: extractApiErrorMessage(err, "Could not confirm agreement."),
      });
    }
  };

  const handleCallbackInModal = async (notificationId: number) => {
    try {
      await respondToNotification({
        notificationId,
        rideId,
        action: "REQUEST_CALLBACK",
        callbackPhone: callbackPhone.trim() || null,
        callbackNote: callbackNote.trim() || null,
      }).unwrap();
      setShowCallbackForm(false);
      setCallbackPhone("");
      setCallbackNote("");
      notify({
        kind: "info",
        text: "Callback request sent to the trip host.",
      });
    } catch (err) {
      notify({
        kind: "error",
        text: extractApiErrorMessage(err, "Could not request callback."),
      });
    }
  };

  const ride = data?.ride;
  const isHost = Boolean(rider && ride && rider.id === ride.creatorId);
  const canJoinOrLeave = ride && ride.status === "planned";
  const canHostEdit =
    isHost && ride && (ride.status === "planned" || ride.status === "active");
  const latestChange = data?.latestChange ?? null;

  return (
    <ModalPortal>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Trip details"
        onClick={onClose}
        className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm sm:p-6"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="flex max-h-[86vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-white/12 bg-[#0f1118] shadow-2xl"
        >
          {/* Fixed Header */}
          <div className="flex shrink-0 items-start justify-between gap-4 border-b border-white/[0.08] px-6 pt-6 pb-4 sm:px-7">
            <div>
              <div className="text-xs font-medium text-slate-400">
                Trip Roster &amp; Planned Stops
              </div>
              <h2 className="mt-1 font-display text-xl font-bold text-white">
                {ride ? ride.title : "Loading trip..."}
              </h2>
            </div>

            <div className="flex items-center gap-2">
              {canHostEdit ? (
                <button
                  type="button"
                  onClick={() => setIsEditingRide(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-orange-500/40 bg-orange-500/15 px-3 py-1.5 text-xs font-bold text-orange-300 transition hover:bg-orange-500/25"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  <span>Edit &amp; Notify Pack</span>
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
              <div className="min-h-0 flex-1 space-y-6 overflow-y-auto overscroll-contain px-6 py-5 sm:px-7">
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

                {/* Host Roll-Call & Rider Agreement Banner for Latest Trip Change */}
                {latestChange ? (
                  <div className="space-y-3 rounded-2xl border border-orange-500/35 bg-[#121521] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs font-bold text-orange-300">
                        <BellRing className="h-4 w-4 text-orange-400" />
                        <span>
                          {latestChange.changeType === "TRIP_CANCELLED"
                            ? "Trip Cancelled Notice"
                            : "Latest Trip Change"}
                        </span>
                      </div>
                      <span className="font-mono text-[11px] text-slate-400">
                        {new Date(latestChange.createdAt).toLocaleString([], {
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>

                    {latestChange.changes.length > 0 ? (
                      <div className="space-y-1 rounded-xl border border-white/[0.07] bg-[#090b10] p-3">
                        {latestChange.changes.map((chg, idx) => (
                          <div
                            key={`${chg.field}-${idx}`}
                            className="flex flex-wrap items-center gap-1.5 font-mono text-[11px]"
                          >
                            <span className="font-semibold text-slate-300">
                              {chg.label}:
                            </span>
                            <span className="text-rose-300 line-through">
                              {formatChangeVal(chg, chg.oldValue)}
                            </span>
                            <ArrowRight className="h-3 w-3 text-slate-500" />
                            <span className="font-semibold text-emerald-300">
                              {formatChangeVal(chg, chg.newValue)}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : null}

                    {latestChange.hostNote ? (
                      <p className="text-xs text-orange-200">
                        <span className="font-semibold">Host Note:</span>{" "}
                        &ldquo;{latestChange.hostNote}&rdquo;
                      </p>
                    ) : null}

                    {/* Host Roll-Call Summary */}
                    {isHost && latestChange.totalNotified > 0 ? (
                      <div className="space-y-2.5 border-t border-white/[0.08] pt-3">
                        <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                          <span className="rounded-lg border border-emerald-500/35 bg-emerald-500/15 px-2.5 py-1 font-semibold text-emerald-300">
                            {latestChange.agreedCount}/
                            {latestChange.totalNotified} Agreed
                          </span>
                          <span className="rounded-lg border border-amber-500/35 bg-amber-500/15 px-2.5 py-1 font-semibold text-amber-300">
                            {latestChange.callbackRequestedCount} Callback
                            Requested
                          </span>
                          <span className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-slate-300">
                            {latestChange.pendingCount} Pending
                          </span>
                        </div>

                        {latestChange.callbackRequests.length > 0 ? (
                          <div className="space-y-2">
                            <div className="text-xs font-semibold text-amber-200">
                              Riders Requesting a Callback:
                            </div>
                            {latestChange.callbackRequests.map((cb) => (
                              <div
                                key={cb.notificationId}
                                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/30 bg-[#090b10] px-3 py-2 text-xs"
                              >
                                <div>
                                  <span className="font-mono font-semibold text-white">
                                    @{cb.username}
                                  </span>
                                  {cb.callbackNote ? (
                                    <span className="ml-2 text-slate-300">
                                      &ldquo;{cb.callbackNote}&rdquo;
                                    </span>
                                  ) : null}
                                </div>
                                {cb.callbackPhone ? (
                                  <a
                                    href={`tel:${cb.callbackPhone}`}
                                    className="inline-flex items-center gap-1 rounded-lg bg-amber-500 px-2.5 py-1 font-bold text-zinc-950 hover:brightness-110"
                                  >
                                    <PhoneCall className="h-3 w-3" />
                                    <span>Call {cb.callbackPhone}</span>
                                  </a>
                                ) : null}
                              </div>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    ) : null}

                    {/* Joined Rider Inline Agreement / Callback Controls */}
                    {!isHost &&
                    latestChange.myNotificationId &&
                    latestChange.changeType === "TRIP_UPDATED" ? (
                      <div className="space-y-2.5 border-t border-white/[0.08] pt-3">
                        <div className="flex flex-wrap items-center gap-2">
                          {latestChange.myAgreementStatus === "AGREED" ? (
                            <span className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-300">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span>You Agreed to Changes</span>
                            </span>
                          ) : (
                            <button
                              type="button"
                              disabled={isResponding}
                              onClick={() =>
                                void handleAgreeInModal(
                                  latestChange.myNotificationId!
                                )
                              }
                              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-3.5 py-1.5 text-xs font-bold text-zinc-950 transition hover:brightness-110 disabled:opacity-50"
                            >
                              <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                              <span>Agree to Changes</span>
                            </button>
                          )}

                          {latestChange.myAgreementStatus ===
                          "CALLBACK_REQUESTED" ? (
                            <span className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/35 bg-amber-500/15 px-3 py-1.5 text-xs font-bold text-amber-300">
                              <AlertTriangle className="h-3.5 w-3.5" />
                              <span>Callback Requested</span>
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                setShowCallbackForm((prev) => !prev)
                              }
                              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/15 px-3 py-1.5 text-xs font-bold text-amber-200 transition hover:bg-amber-500/25"
                            >
                              <PhoneCall className="h-3.5 w-3.5" />
                              <span>Disagree / Request Callback</span>
                            </button>
                          )}

                          {data.hostPhone ? (
                            <a
                              href={`tel:${data.hostPhone}`}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.05] px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-orange-400/50 hover:text-orange-300"
                            >
                              <Phone className="h-3.5 w-3.5" />
                              <span>Call Host</span>
                            </a>
                          ) : null}
                        </div>

                        {showCallbackForm ? (
                          <div className="space-y-2 rounded-xl border border-amber-500/30 bg-[#090b10] p-3">
                            <div className="grid gap-2 sm:grid-cols-2">
                              <input
                                type="tel"
                                value={callbackPhone}
                                onChange={(e) =>
                                  setCallbackPhone(e.target.value)
                                }
                                placeholder="Your phone (optional)"
                                className="rounded-xl border border-white/12 bg-[#121622] px-3 py-2 text-xs text-white outline-none focus:border-amber-400"
                              />
                              <input
                                type="text"
                                value={callbackNote}
                                onChange={(e) =>
                                  setCallbackNote(e.target.value)
                                }
                                placeholder="Question / note for host..."
                                className="rounded-xl border border-white/12 bg-[#121622] px-3 py-2 text-xs text-white outline-none focus:border-amber-400"
                              />
                            </div>
                            <div className="flex justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => setShowCallbackForm(false)}
                                className="rounded-xl border border-white/10 px-3 py-1 text-xs text-slate-300"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                disabled={isResponding}
                                onClick={() =>
                                  void handleCallbackInModal(
                                    latestChange.myNotificationId!
                                  )
                                }
                                className="rounded-xl bg-amber-500 px-3 py-1 text-xs font-bold text-zinc-950"
                              >
                                Send Callback Request
                              </button>
                            </div>
                          </div>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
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
                          className="flex items-center justify-between gap-3 rounded-2xl border border-white/[0.07] bg-[#0a0c12] px-4 py-3"
                        >
                          <div className="flex items-center gap-3">
                            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/[0.08] font-mono text-xs font-bold text-slate-200">
                              {index + 1}
                            </span>
                            <div>
                              <div className="text-sm font-semibold text-white">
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
                            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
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
                          href={`/riders/${p.riderId}`}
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
                                <span className="rounded bg-orange-500/20 px-1.5 py-0.5 text-[10px] font-bold uppercase text-orange-300">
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

              {/* Fixed Footer Join / Leave / Edit Action */}
              <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] px-6 py-4 sm:px-7">
                {!canJoinOrLeave ? (
                  <span className="text-xs text-slate-400">
                    {ride.status === "active"
                      ? "This trip is currently underway — joining is closed."
                      : ride.status === "cancelled"
                      ? "This trip was cancelled by the host."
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
                    You are hosting this trip — trip alerts fan out to all joined riders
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
    </ModalPortal>
  );
}
