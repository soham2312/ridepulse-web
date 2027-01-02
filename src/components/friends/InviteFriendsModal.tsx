"use client";

import {
  Bike,
  Check,
  Loader2,
  Send,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { extractApiErrorMessage } from "@/api/client";
import {
  useGetFriendsOverviewQuery,
  useInviteFriendsToRideMutation,
} from "@/api/friends.api";
import { ModalPortal } from "@/components/ui/ModalPortal";
import { useAuthSession } from "@/hooks/useAuthSession";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";

export interface InviteFriendsModalProps {
  rideId: number;
  rideTitle: string;
  alreadyJoinedRiderIds: ReadonlySet<number>;
  onClose: () => void;
}

export function InviteFriendsModal({
  rideId,
  rideTitle,
  alreadyJoinedRiderIds,
  onClose,
}: InviteFriendsModalProps) {
  useBodyScrollLock(true);

  const { notify } = useAuthSession();
  const { data, isLoading } = useGetFriendsOverviewQuery();
  const [inviteFriends, { isLoading: isInviting }] =
    useInviteFriendsToRideMutation();

  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());

  const friends = data?.friends ?? [];
  const availableFriends = useMemo(
    () => friends.filter((f) => !alreadyJoinedRiderIds.has(f.riderId)),
    [friends, alreadyJoinedRiderIds]
  );

  const toggleFriend = (friendId: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(friendId)) {
        next.delete(friendId);
      } else {
        next.add(friendId);
      }
      return next;
    });
  };

  const handleSendInvites = async () => {
    if (selectedIds.size === 0) return;
    try {
      const res = await inviteFriends({
        rideId,
        friendRiderIds: Array.from(selectedIds),
      }).unwrap();
      notify({
        kind: "success",
        text: `Sent trip invite to ${res.invitedCount} friend${
          res.invitedCount === 1 ? "" : "s"
        }!`,
      });
      onClose();
    } catch (err) {
      notify({
        kind: "error",
        text: extractApiErrorMessage(err, "Could not send trip invites."),
      });
    }
  };

  return (
    <ModalPortal>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Invite friends to trip"
        onClick={onClose}
        className="fixed inset-0 z-[75] flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="rp-safe-pb flex max-h-[85dvh] w-full flex-col overflow-hidden rounded-t-3xl border border-white/15 bg-[#0f1118] shadow-2xl sm:max-w-md sm:rounded-3xl sm:pb-0"
        >
          <div className="flex items-start justify-between gap-3 border-b border-white/[0.08] px-5 pt-5 pb-3.5">
            <div className="min-w-0">
              <div className="text-xs font-semibold uppercase tracking-wider text-orange-300">
                Invite Riding Crew
              </div>
              <h3 className="mt-0.5 truncate font-display text-base font-bold text-white sm:text-lg">
                {rideTitle}
              </h3>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close invite friends modal"
              className="rounded-xl p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="rp-scroll-thin min-h-0 flex-1 space-y-2.5 overflow-y-auto px-5 py-4">
            {isLoading ? (
              <div className="flex items-center justify-center py-10">
                <Loader2 className="h-6 w-6 animate-spin text-orange-400" />
              </div>
            ) : friends.length === 0 ? (
              <div className="space-y-3 rounded-2xl border border-white/[0.08] bg-[#090b10] p-5 text-center">
                <Users className="mx-auto h-8 w-8 text-slate-500" />
                <p className="text-xs text-slate-300">
                  You haven&apos;t added any riding friends yet.
                </p>
                <Link
                  href="/friends"
                  onClick={onClose}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 px-3.5 py-1.5 text-xs font-bold text-zinc-950 transition hover:brightness-110"
                >
                  Find &amp; Add Friends
                </Link>
              </div>
            ) : availableFriends.length === 0 ? (
              <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/10 p-5 text-center text-xs text-emerald-200">
                All of your friends have already joined this trip!
              </div>
            ) : (
              availableFriends.map((friend) => {
                const isChecked = selectedIds.has(friend.riderId);
                const label = friend.displayName || `@${friend.username}`;
                return (
                  <button
                    key={friend.riderId}
                    type="button"
                    onClick={() => toggleFriend(friend.riderId)}
                    className={`flex w-full items-center justify-between gap-3 rounded-2xl border p-3 text-left transition ${
                      isChecked
                        ? "border-orange-400/60 bg-orange-500/12"
                        : "border-white/[0.08] bg-[#090b10] hover:border-white/20"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="truncate text-sm font-bold text-white">
                        {label}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                        <span className="font-mono text-emerald-300">
                          @{friend.username}
                        </span>
                        {friend.bikeModel ? (
                          <span className="inline-flex items-center gap-1">
                            <Bike className="h-3 w-3 text-orange-400" />
                            {friend.bikeModel}
                          </span>
                        ) : null}
                      </div>
                    </div>

                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border transition ${
                        isChecked
                          ? "border-orange-400 bg-orange-500 text-zinc-950"
                          : "border-white/20 bg-white/[0.03] text-transparent"
                      }`}
                    >
                      <Check className="h-3.5 w-3.5 stroke-[2.8]" />
                    </span>
                  </button>
                );
              })
            )}
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-white/[0.08] px-5 py-3.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-white/10 px-3.5 py-2 text-xs font-medium text-slate-300 hover:bg-white/[0.06]"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={selectedIds.size === 0 || isInviting}
              onClick={() => void handleSendInvites()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 px-4 py-2 text-xs font-bold text-zinc-950 shadow shadow-orange-500/20 transition hover:brightness-110 disabled:opacity-45"
            >
              {isInviting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
              <span>
                Send Invite{selectedIds.size > 0 ? ` (${selectedIds.size})` : ""}
              </span>
            </button>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}
