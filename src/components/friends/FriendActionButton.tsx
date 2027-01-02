"use client";

import {
  Check,
  Clock,
  Loader2,
  UserCheck,
  UserMinus,
  UserPlus,
  X,
} from "lucide-react";
import { extractApiErrorMessage } from "@/api/client";
import {
  useAcceptFriendRequestMutation,
  useDeclineFriendRequestMutation,
  useGetFriendshipStatusQuery,
  useRemoveFriendMutation,
  useSendFriendRequestMutation,
} from "@/api/friends.api";
import { useAuthSession } from "@/hooks/useAuthSession";

export interface FriendActionButtonProps {
  targetRiderId: number;
  targetUsername: string;
  compact?: boolean;
}

export function FriendActionButton({
  targetRiderId,
  targetUsername,
  compact = false,
}: FriendActionButtonProps) {
  const { rider: currentRider, notify } = useAuthSession();
  const isSelf = !currentRider || currentRider.id === targetRiderId;

  const { data: statusRes, isLoading: isLoadingStatus } =
    useGetFriendshipStatusQuery(targetRiderId, {
      skip: isSelf || targetRiderId <= 0,
    });

  const [sendRequest, { isLoading: isSending }] =
    useSendFriendRequestMutation();
  const [acceptRequest, { isLoading: isAccepting }] =
    useAcceptFriendRequestMutation();
  const [declineRequest, { isLoading: isDeclining }] =
    useDeclineFriendRequestMutation();
  const [removeFriend, { isLoading: isRemoving }] = useRemoveFriendMutation();

  if (isSelf || targetRiderId <= 0) {
    return null;
  }

  if (isLoadingStatus) {
    return (
      <span className="inline-flex h-8 w-24 animate-pulse rounded-xl bg-white/[0.06]" />
    );
  }

  const status = statusRes?.status ?? "NONE";
  const isBusy = isSending || isAccepting || isDeclining || isRemoving;

  const handleSend = async () => {
    try {
      const res = await sendRequest(targetRiderId).unwrap();
      notify({
        kind: "success",
        text:
          res.status === "FRIENDS"
            ? `You and @${targetUsername} are now riding friends!`
            : `Friend request sent to @${targetUsername}.`,
      });
    } catch (err) {
      notify({
        kind: "error",
        text: extractApiErrorMessage(err, "Could not send friend request."),
      });
    }
  };

  const handleAccept = async () => {
    try {
      await acceptRequest(targetRiderId).unwrap();
      notify({
        kind: "success",
        text: `Accepted @${targetUsername}'s friend request!`,
      });
    } catch (err) {
      notify({
        kind: "error",
        text: extractApiErrorMessage(err, "Could not accept friend request."),
      });
    }
  };

  const handleDecline = async () => {
    try {
      await declineRequest(targetRiderId).unwrap();
      notify({
        kind: "info",
        text: `Declined friend request from @${targetUsername}.`,
      });
    } catch (err) {
      notify({
        kind: "error",
        text: extractApiErrorMessage(err, "Could not decline friend request."),
      });
    }
  };

  const handleRemove = async (isCancel: boolean) => {
    try {
      await removeFriend(targetRiderId).unwrap();
      notify({
        kind: "info",
        text: isCancel
          ? `Cancelled friend request to @${targetUsername}.`
          : `Removed @${targetUsername} from your friends list.`,
      });
    } catch (err) {
      notify({
        kind: "error",
        text: extractApiErrorMessage(err, "Could not update friend status."),
      });
    }
  };

  if (status === "BLOCKED") {
    return null;
  }

  const padClass = compact ? "px-2.5 py-1 text-[11px]" : "px-3.5 py-1.5 text-xs";

  if (status === "FRIENDS") {
    return (
      <div className="inline-flex flex-wrap items-center gap-1.5">
        <span
          className={`inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/15 font-bold text-emerald-300 ${padClass}`}
        >
          <UserCheck className="h-3.5 w-3.5" />
          <span>Friends</span>
        </span>
        <button
          type="button"
          disabled={isBusy}
          onClick={() => void handleRemove(false)}
          title={`Remove @${targetUsername} from friends`}
          className={`inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/[0.04] font-medium text-slate-300 transition hover:border-rose-400/50 hover:text-rose-300 disabled:opacity-50 ${padClass}`}
        >
          {isRemoving ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <UserMinus className="h-3.5 w-3.5" />
          )}
          <span>Unfriend</span>
        </button>
      </div>
    );
  }

  if (status === "PENDING_SENT") {
    return (
      <div className="inline-flex flex-wrap items-center gap-1.5">
        <span
          className={`inline-flex items-center gap-1.5 rounded-xl border border-amber-500/35 bg-amber-500/12 font-semibold text-amber-300 ${padClass}`}
        >
          <Clock className="h-3.5 w-3.5" />
          <span>Request Sent</span>
        </span>
        <button
          type="button"
          disabled={isBusy}
          onClick={() => void handleRemove(true)}
          className={`inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/[0.04] font-medium text-slate-300 transition hover:border-white/25 hover:text-white disabled:opacity-50 ${padClass}`}
        >
          <X className="h-3.5 w-3.5" />
          <span>Cancel</span>
        </button>
      </div>
    );
  }

  if (status === "PENDING_RECEIVED") {
    return (
      <div className="inline-flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          disabled={isBusy}
          onClick={() => void handleAccept()}
          className={`inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 font-bold text-zinc-950 shadow shadow-emerald-500/20 transition hover:brightness-110 disabled:opacity-50 ${padClass}`}
        >
          {isAccepting ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Check className="h-3.5 w-3.5 stroke-[2.5]" />
          )}
          <span>Accept Request</span>
        </button>
        <button
          type="button"
          disabled={isBusy}
          onClick={() => void handleDecline()}
          className={`inline-flex items-center gap-1 rounded-xl border border-white/12 bg-white/[0.04] font-medium text-slate-300 transition hover:border-rose-400/50 hover:text-rose-300 disabled:opacity-50 ${padClass}`}
        >
          <X className="h-3.5 w-3.5" />
          <span>Decline</span>
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      disabled={isBusy}
      onClick={() => void handleSend()}
      className={`inline-flex items-center gap-1.5 rounded-xl border border-orange-400/45 bg-orange-500/15 font-bold text-orange-200 transition hover:border-orange-400 hover:bg-orange-500/25 disabled:opacity-50 ${padClass}`}
    >
      {isSending ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
      ) : (
        <UserPlus className="h-3.5 w-3.5" />
      )}
      <span>Add Friend</span>
    </button>
  );
}
