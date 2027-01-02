"use client";

import {
  ArrowLeft,
  Bike,
  Check,
  Compass,
  Loader2,
  LogIn,
  Search,
  Sparkles,
  UserMinus,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { extractApiErrorMessage } from "@/api/client";
import {
  useAcceptFriendRequestMutation,
  useDeclineFriendRequestMutation,
  useGetFriendSuggestionsQuery,
  useGetFriendsOverviewQuery,
  useRemoveFriendMutation,
  useSendFriendRequestMutation,
} from "@/api/friends.api";
import { useAuthSession } from "@/hooks/useAuthSession";
import { rememberRiderIds } from "@/lib/riderDirectory";

type FriendsHubTab = "friends" | "requests" | "suggestions";

export default function FriendsPage() {
  const { rider, isHydrated, notify } = useAuthSession();
  const isLoggedIn = Boolean(rider);

  const [activeTab, setActiveTab] = useState<FriendsHubTab>("friends");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const {
    data: overview,
    isLoading: isLoadingOverview,
  } = useGetFriendsOverviewQuery(undefined, {
    skip: !isHydrated || !isLoggedIn,
  });

  const {
    data: suggestions = [],
    isLoading: isLoadingSuggestions,
  } = useGetFriendSuggestionsQuery(undefined, {
    skip: !isHydrated || !isLoggedIn,
  });

  const [sendRequest, { isLoading: isSending }] =
    useSendFriendRequestMutation();
  const [acceptRequest, { isLoading: isAccepting }] =
    useAcceptFriendRequestMutation();
  const [declineRequest, { isLoading: isDeclining }] =
    useDeclineFriendRequestMutation();
  const [removeFriend, { isLoading: isRemoving }] = useRemoveFriendMutation();

  const friends = overview?.friends ?? [];
  const incomingRequests = overview?.incomingRequests ?? [];
  const outgoingRequests = overview?.outgoingRequests ?? [];

  // Cache username -> riderId mappings so clicking any friend/suggestion opens /riders/[username] with zero extra DB calls
  useEffect(() => {
    const entries = [
      ...friends.map((f) => ({ username: f.username, riderId: f.riderId })),
      ...incomingRequests.map((r) => ({
        username: r.username,
        riderId: r.riderId,
      })),
      ...outgoingRequests.map((r) => ({
        username: r.username,
        riderId: r.riderId,
      })),
      ...suggestions.map((s) => ({
        username: s.username,
        riderId: s.riderId,
      })),
    ];
    if (entries.length > 0) {
      rememberRiderIds(entries);
    }
  }, [friends, incomingRequests, outgoingRequests, suggestions]);

  const normalizedSearch = searchQuery.trim().toLowerCase();

  const filteredFriends = useMemo(() => {
    if (!normalizedSearch) return friends;
    return friends.filter((f) =>
      [f.username, f.displayName ?? "", f.bikeModel ?? ""]
        .join(" ")
        .toLowerCase()
        .includes(normalizedSearch)
    );
  }, [friends, normalizedSearch]);

  const filteredSuggestions = useMemo(() => {
    if (!normalizedSearch) return suggestions;
    return suggestions.filter((s) =>
      [s.username, s.displayName ?? "", s.bikeModel ?? ""]
        .join(" ")
        .toLowerCase()
        .includes(normalizedSearch)
    );
  }, [suggestions, normalizedSearch]);

  if (!isHydrated) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
        <div className="h-44 animate-pulse rounded-3xl bg-white/[0.05]" />
      </main>
    );
  }

  if (!isLoggedIn) {
    return (
      <main className="mx-auto max-w-xl space-y-6 px-4 py-12 sm:px-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 transition hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Explore Trips</span>
        </Link>

        <section className="space-y-4 rounded-3xl border border-white/[0.1] bg-[#0f1118] p-7 text-center shadow-2xl">
          <Users className="mx-auto h-10 w-10 text-orange-400" />
          <h1 className="font-display text-2xl font-bold text-white">
            Sign in to build your Riding Crew
          </h1>
          <p className="text-sm text-slate-400">
            Connect with riders you&apos;ve ridden with, get friend-ranked trip
            recommendations, and invite your crew to upcoming runs.
          </p>
          <div className="pt-2">
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-orange-500 to-amber-500 px-5 py-2.5 text-xs font-bold text-zinc-950 shadow-lg shadow-orange-500/20 transition hover:brightness-110"
            >
              <LogIn className="h-4 w-4" />
              <span>Log In with Google</span>
            </Link>
          </div>
        </section>
      </main>
    );
  }

  const handleSend = async (riderId: number, username: string) => {
    try {
      const res = await sendRequest(riderId).unwrap();
      notify({
        kind: "success",
        text:
          res.status === "FRIENDS"
            ? `Connected with @${username}!`
            : `Friend request sent to @${username}.`,
      });
    } catch (err) {
      notify({
        kind: "error",
        text: extractApiErrorMessage(err, "Could not send friend request."),
      });
    }
  };

  const handleAccept = async (riderId: number, username: string) => {
    try {
      await acceptRequest(riderId).unwrap();
      notify({
        kind: "success",
        text: `You and @${username} are now friends!`,
      });
    } catch (err) {
      notify({
        kind: "error",
        text: extractApiErrorMessage(err, "Could not accept friend request."),
      });
    }
  };

  const handleDecline = async (riderId: number, username: string) => {
    try {
      await declineRequest(riderId).unwrap();
      notify({
        kind: "info",
        text: `Declined friend request from @${username}.`,
      });
    } catch (err) {
      notify({
        kind: "error",
        text: extractApiErrorMessage(err, "Could not decline friend request."),
      });
    }
  };

  const handleRemove = async (
    riderId: number,
    username: string,
    isCancel: boolean
  ) => {
    try {
      await removeFriend(riderId).unwrap();
      notify({
        kind: "info",
        text: isCancel
          ? `Cancelled friend request to @${username}.`
          : `Removed @${username} from friends.`,
      });
    } catch (err) {
      notify({
        kind: "error",
        text: extractApiErrorMessage(err, "Could not update friend list."),
      });
    }
  };

  const totalRequests = incomingRequests.length + outgoingRequests.length;

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 transition hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Explore Trips</span>
        </Link>

        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-2xl border border-emerald-500/35 bg-emerald-500/12 px-3.5 py-1.5 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/20"
        >
          <Compass className="h-3.5 w-3.5" />
          <span>Browse Friends&apos; Trips</span>
        </Link>
      </div>

      {/* Header Card */}
      <section className="rounded-3xl border border-white/[0.09] bg-gradient-to-br from-[#151a2a] via-[#0f121b] to-[#090b10] p-6 shadow-2xl sm:p-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-orange-500/35 bg-orange-500/15 px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-orange-300">
              <Users className="h-3 w-3" />
              <span>Pack Network</span>
            </div>
            <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
              Riding Crew &amp; Friends
            </h1>
            <p className="text-xs text-slate-400 sm:text-sm">
              Connect with fellow riders to unlock friend-ranked trip
              recommendations and one-click pack invites.
            </p>
          </div>

          {/* Tabs */}
          <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-white/10 bg-[#090b10]/90 p-1.5">
            <button
              type="button"
              onClick={() => setActiveTab("friends")}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                activeTab === "friends"
                  ? "bg-orange-500 text-zinc-950 shadow"
                  : "text-slate-300 hover:bg-white/[0.06] hover:text-white"
              }`}
            >
              <span>My Friends</span>
              <span
                className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                  activeTab === "friends"
                    ? "bg-zinc-950/20 text-zinc-950"
                    : "bg-white/10 text-slate-300"
                }`}
              >
                {friends.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("requests")}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                activeTab === "requests"
                  ? "bg-orange-500 text-zinc-950 shadow"
                  : "text-slate-300 hover:bg-white/[0.06] hover:text-white"
              }`}
            >
              <span>Requests</span>
              {totalRequests > 0 ? (
                <span
                  className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                    activeTab === "requests"
                      ? "bg-zinc-950/20 text-zinc-950"
                      : incomingRequests.length > 0
                      ? "bg-orange-500 text-zinc-950"
                      : "bg-white/10 text-slate-300"
                  }`}
                >
                  {incomingRequests.length > 0
                    ? incomingRequests.length
                    : totalRequests}
                </span>
              ) : null}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("suggestions")}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                activeTab === "suggestions"
                  ? "bg-orange-500 text-zinc-950 shadow"
                  : "text-slate-300 hover:bg-white/[0.06] hover:text-white"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Discover Riders</span>
            </button>
          </div>
        </div>

        {/* Search Input for Friends / Suggestions */}
        {activeTab !== "requests" ? (
          <div className="relative mt-5">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter riders by @username, name, or motorcycle..."
              className="w-full rounded-2xl border border-white/10 bg-[#090b10] py-2.5 pr-4 pl-10 text-sm text-white placeholder-slate-500 outline-none transition focus:border-orange-400/70"
            />
          </div>
        ) : null}
      </section>

      {/* Tab 1: My Friends */}
      {activeTab === "friends" ? (
        isLoadingOverview ? (
          <div className="flex items-center justify-center py-14">
            <Loader2 className="h-7 w-7 animate-spin text-orange-400" />
          </div>
        ) : filteredFriends.length === 0 ? (
          <section className="space-y-4 rounded-3xl border border-white/[0.08] bg-[#0f1118] p-10 text-center">
            <Users className="mx-auto h-10 w-10 text-slate-500" />
            <h2 className="font-display text-lg font-bold text-white">
              {friends.length === 0
                ? "No riding friends added yet"
                : "No friends match your search"}
            </h2>
            <p className="mx-auto max-w-md text-xs text-slate-400 sm:text-sm">
              {friends.length === 0
                ? "Discover riders you've shared trips or Ride DNA tags with and build your crew."
                : "Try searching by another @username or motorcycle."}
            </p>
            {friends.length === 0 ? (
              <button
                type="button"
                onClick={() => setActiveTab("suggestions")}
                className="inline-flex items-center gap-1.5 rounded-2xl bg-gradient-to-r from-orange-500 to-amber-500 px-4 py-2 text-xs font-bold text-zinc-950 shadow transition hover:brightness-110"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Discover Suggested Riders</span>
              </button>
            ) : null}
          </section>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {filteredFriends.map((friend) => {
              const title = friend.displayName || `@${friend.username}`;
              const initials = title.replace(/^@/, "").slice(0, 2).toUpperCase();
              return (
                <article
                  key={friend.riderId}
                  className="flex items-center justify-between gap-3 rounded-3xl border border-white/[0.08] bg-[#0f1118] p-5 transition hover:border-white/20"
                >
                  <Link
                    href={`/riders/${encodeURIComponent(friend.username)}`}
                    className="flex min-w-0 items-center gap-3.5"
                  >
                    {friend.avatarUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={friend.avatarUrl}
                        alt={title}
                        className="h-12 w-12 shrink-0 rounded-full border border-orange-400/50 object-cover"
                      />
                    ) : (
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-orange-400/40 bg-orange-500/15 font-display text-sm font-bold text-orange-300">
                        {initials}
                      </div>
                    )}
                    <div className="min-w-0 space-y-0.5">
                      <div className="truncate font-display text-base font-bold text-white hover:text-orange-300">
                        {title}
                      </div>
                      <div className="font-mono text-xs text-emerald-300">
                        @{friend.username}
                      </div>
                      <div className="flex flex-wrap items-center gap-2.5 pt-0.5 text-[11px] text-slate-400">
                        <span className="inline-flex items-center gap-1">
                          <Bike className="h-3 w-3 text-orange-400" />
                          {friend.bikeModel || "Pack Rider"}
                        </span>
                        {friend.sharedRidesCount > 0 ? (
                          <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-300">
                            {friend.sharedRidesCount} shared ride
                            {friend.sharedRidesCount === 1 ? "" : "s"}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </Link>

                  <button
                    type="button"
                    disabled={isRemoving}
                    onClick={() =>
                      void handleRemove(friend.riderId, friend.username, false)
                    }
                    className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-rose-400/50 hover:text-rose-300 disabled:opacity-50"
                  >
                    <UserMinus className="h-3.5 w-3.5" />
                    <span>Unfriend</span>
                  </button>
                </article>
              );
            })}
          </div>
        )
      ) : null}

      {/* Tab 2: Incoming & Outgoing Requests */}
      {activeTab === "requests" ? (
        <div className="space-y-6">
          <section className="space-y-3">
            <h2 className="font-display text-base font-bold text-white">
              Incoming Friend Requests ({incomingRequests.length})
            </h2>
            {incomingRequests.length === 0 ? (
              <div className="rounded-2xl border border-white/[0.07] bg-[#0f1118] p-6 text-xs text-slate-400">
                No incoming friend requests right now.
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {incomingRequests.map((req) => {
                  const title = req.displayName || `@${req.username}`;
                  return (
                    <article
                      key={req.friendshipId}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-orange-500/30 bg-[#121520] p-4"
                    >
                      <Link
                        href={`/riders/${encodeURIComponent(req.username)}`}
                        className="min-w-0 space-y-0.5"
                      >
                        <div className="truncate font-display text-sm font-bold text-white hover:text-orange-300">
                          {title}
                        </div>
                        <div className="font-mono text-xs text-emerald-300">
                          @{req.username}
                        </div>
                        {req.bikeModel ? (
                          <div className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                            <Bike className="h-3 w-3 text-orange-400" />
                            {req.bikeModel}
                          </div>
                        ) : null}
                      </Link>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={isAccepting || isDeclining}
                          onClick={() =>
                            void handleAccept(req.riderId, req.username)
                          }
                          className="inline-flex items-center gap-1 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-3 py-1.5 text-xs font-bold text-zinc-950 transition hover:brightness-110 disabled:opacity-50"
                        >
                          <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                          <span>Accept</span>
                        </button>
                        <button
                          type="button"
                          disabled={isAccepting || isDeclining}
                          onClick={() =>
                            void handleDecline(req.riderId, req.username)
                          }
                          className="inline-flex items-center gap-1 rounded-xl border border-white/12 bg-white/[0.04] px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:border-rose-400/50 hover:text-rose-300 disabled:opacity-50"
                        >
                          <X className="h-3.5 w-3.5" />
                          <span>Decline</span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-base font-bold text-white">
              Sent Friend Requests ({outgoingRequests.length})
            </h2>
            {outgoingRequests.length === 0 ? (
              <div className="rounded-2xl border border-white/[0.07] bg-[#0f1118] p-6 text-xs text-slate-400">
                No pending outgoing requests.
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {outgoingRequests.map((req) => {
                  const title = req.displayName || `@${req.username}`;
                  return (
                    <article
                      key={req.friendshipId}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#0f1118] p-4"
                    >
                      <Link
                        href={`/riders/${encodeURIComponent(req.username)}`}
                        className="min-w-0 space-y-0.5"
                      >
                        <div className="truncate font-display text-sm font-bold text-white hover:text-orange-300">
                          {title}
                        </div>
                        <div className="font-mono text-xs text-emerald-300">
                          @{req.username}
                        </div>
                      </Link>

                      <button
                        type="button"
                        disabled={isRemoving}
                        onClick={() =>
                          void handleRemove(req.riderId, req.username, true)
                        }
                        className="inline-flex items-center gap-1 rounded-xl border border-white/12 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-white/25 hover:text-white disabled:opacity-50"
                      >
                        <X className="h-3.5 w-3.5" />
                        <span>Cancel</span>
                      </button>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      ) : null}

      {/* Tab 3: Suggested Riders */}
      {activeTab === "suggestions" ? (
        isLoadingSuggestions ? (
          <div className="flex items-center justify-center py-14">
            <Loader2 className="h-7 w-7 animate-spin text-orange-400" />
          </div>
        ) : filteredSuggestions.length === 0 ? (
          <div className="rounded-3xl border border-white/[0.08] bg-[#0f1118] p-10 text-center text-sm text-slate-400">
            No additional rider suggestions right now.
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {filteredSuggestions.map((sug) => {
              const title = sug.displayName || `@${sug.username}`;
              const initials = title.replace(/^@/, "").slice(0, 2).toUpperCase();
              return (
                <article
                  key={sug.riderId}
                  className="flex items-center justify-between gap-3 rounded-3xl border border-white/[0.08] bg-[#0f1118] p-5 transition hover:border-white/20"
                >
                  <Link
                    href={`/riders/${encodeURIComponent(sug.username)}`}
                    className="flex min-w-0 items-center gap-3.5"
                  >
                    {sug.avatarUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={sug.avatarUrl}
                        alt={title}
                        className="h-12 w-12 shrink-0 rounded-full border border-white/15 object-cover"
                      />
                    ) : (
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-orange-400/40 bg-orange-500/15 font-display text-sm font-bold text-orange-300">
                        {initials}
                      </div>
                    )}
                    <div className="min-w-0 space-y-0.5">
                      <div className="truncate font-display text-base font-bold text-white hover:text-orange-300">
                        {title}
                      </div>
                      <div className="font-mono text-xs text-emerald-300">
                        @{sug.username}
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[11px] text-slate-400">
                        {sug.sharedRidesCount > 0 ? (
                          <span className="rounded-full border border-orange-500/35 bg-orange-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-orange-300">
                            Rode together ({sug.sharedRidesCount})
                          </span>
                        ) : null}
                        {sug.dnaOverlapCount > 0 ? (
                          <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-300">
                            {sug.dnaOverlapCount} DNA match
                            {sug.dnaOverlapCount === 1 ? "" : "es"}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </Link>

                  <button
                    type="button"
                    disabled={isSending}
                    onClick={() => void handleSend(sug.riderId, sug.username)}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-orange-400/45 bg-orange-500/15 px-3 py-1.5 text-xs font-bold text-orange-200 transition hover:border-orange-400 hover:bg-orange-500/25 disabled:opacity-50"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    <span>Add Friend</span>
                  </button>
                </article>
              );
            })}
          </div>
        )
      ) : null}
    </main>
  );
}
