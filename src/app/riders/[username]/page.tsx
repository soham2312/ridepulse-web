"use client";

import {
  ArrowLeft,
  Bike,
  Calendar,
  CheckCircle2,
  Compass,
  Flame,
  Gauge,
  LogIn,
  MapPin,
  Pencil,
  Route,
  Sparkles,
  Users,
  ZoomIn,
} from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useGetRidesQuery } from "@/api/rides.api";
import { useGetRiderProfileByIdQuery } from "@/api/riders.api";
import { FriendActionButton } from "@/components/friends/FriendActionButton";
import { TripDetailModal } from "@/components/home/TripDetailModal";
import { AvatarLightboxModal } from "@/components/profile/AvatarLightboxModal";
import { RiderProfileEditor } from "@/components/profile/RiderProfileEditor";
import { useAuthSession } from "@/hooks/useAuthSession";
import { lookupCachedRiderId, rememberRiderIds } from "@/lib/riderDirectory";
import type { PublicRiderProfile } from "@/types/rider";
import type { TripFilterTab } from "@/types/ride";

const STATUS_BADGE: Record<string, { label: string; className: string }> = {
  active: {
    label: "Ongoing",
    className: "border-emerald-500/35 bg-emerald-500/12 text-emerald-300",
  },
  planned: {
    label: "Upcoming",
    className: "border-orange-500/35 bg-orange-500/12 text-orange-300",
  },
  completed: {
    label: "Completed",
    className: "border-slate-600/50 bg-slate-800/80 text-slate-300",
  },
};

export default function PublicRiderProfileByUsernamePage() {
  const router = useRouter();
  const params = useParams<{ username: string }>();
  const rawParam = decodeURIComponent(params?.username ?? "").trim();
  const isLegacyNumericParam = /^\d+$/.test(rawParam);
  const legacyNumericId = isLegacyNumericParam ? Number(rawParam) : null;
  const normalizedUsername = rawParam.replace(/^@/, "").toLowerCase();

  const { rider: currentRider, isHydrated } = useAuthSession();
  const isLoggedIn = Boolean(currentRider);

  const [isAvatarEnlarged, setIsAvatarEnlarged] = useState<boolean>(false);
  const [isEditingOwnProfile, setIsEditingOwnProfile] =
    useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<TripFilterTab>("all");
  const [detailRideId, setDetailRideId] = useState<number | null>(null);

  // Check zero-DB-call sources first: currentRider, localStorage directory, or legacy numeric URL
  const immediateRiderId = useMemo(() => {
    if (!isHydrated) return null;
    if (legacyNumericId !== null && legacyNumericId > 0) {
      return legacyNumericId;
    }
    if (!normalizedUsername) return null;
    if (
      currentRider &&
      currentRider.username.toLowerCase() === normalizedUsername
    ) {
      return currentRider.id;
    }
    return lookupCachedRiderId(normalizedUsername);
  }, [isHydrated, legacyNumericId, normalizedUsername, currentRider]);

  // Only query rides feed if riderId is not yet known in memory/cache (avoids extra DB call)
  const { data: allRides = [], isLoading: isLoadingRides } = useGetRidesQuery(
    { status: "all" },
    { skip: !isHydrated || Boolean(immediateRiderId) }
  );

  // Cache host mappings if fallback feed was loaded
  useEffect(() => {
    if (allRides.length > 0) {
      rememberRiderIds(
        allRides.map((r) => ({
          username: r.hostUsername,
          riderId: r.creatorId,
        }))
      );
    }
  }, [allRides]);

  // Resolve numeric riderId so the backend DB is always queried by PK (`GET /api/riders/{riderId}`)
  const resolvedRiderId = useMemo(() => {
    if (immediateRiderId) return immediateRiderId;
    if (!normalizedUsername) return null;

    const hostMatch = allRides.find(
      (r) => r.hostUsername.toLowerCase() === normalizedUsername
    );
    return hostMatch ? hostMatch.creatorId : null;
  }, [immediateRiderId, normalizedUsername, allRides]);

  const {
    data: apiProfile,
    isLoading: isLoadingProfile,
    isError: isProfileError,
  } = useGetRiderProfileByIdQuery(resolvedRiderId ?? 0, {
    skip: !isHydrated || !resolvedRiderId,
  });

  // Replace any legacy numeric `/riders/1` URL with `/riders/<username>` so riderId is never shown in the UI
  useEffect(() => {
    if (isLegacyNumericParam && apiProfile?.username) {
      router.replace(`/riders/${encodeURIComponent(apiProfile.username)}`);
    }
  }, [isLegacyNumericParam, apiProfile?.username, router]);

  const profile: PublicRiderProfile | null = useMemo(() => {
    if (apiProfile) return apiProfile;
    if (!resolvedRiderId) return null;

    if (currentRider && currentRider.id === resolvedRiderId) {
      const ownRides = isLoggedIn
        ? allRides.filter(
            (r) => r.joinedByMe || r.creatorId === currentRider.id
          )
        : [];
      return {
        id: currentRider.id,
        username: currentRider.username,
        displayName: currentRider.displayName,
        avatarUrl: currentRider.avatarUrl,
        bikeModel: currentRider.bikeModel,
        createdAt: currentRider.createdAt ?? null,
        preferences: isLoggedIn ? currentRider.preferences : [],
        rides: ownRides,
      };
    }

    const hostedFromFeed = allRides.filter(
      (r) => r.creatorId === resolvedRiderId
    );
    if (hostedFromFeed.length > 0) {
      const first = hostedFromFeed[0]!;
      return {
        id: first.creatorId,
        username: first.hostUsername,
        displayName: null,
        avatarUrl: first.hostAvatarUrl,
        bikeModel: null,
        createdAt: null,
        preferences: [],
        rides: isLoggedIn ? hostedFromFeed : [],
      };
    }

    return null;
  }, [apiProfile, resolvedRiderId, currentRider, isLoggedIn, allRides]);

  const groupedPreferences = useMemo(() => {
    if (!isLoggedIn) return [];
    const map = new Map<string, { categoryName: string; items: string[] }>();
    for (const pref of profile?.preferences ?? []) {
      const group = map.get(pref.categoryCode) ?? {
        categoryName: pref.categoryName,
        items: [],
      };
      group.items.push(pref.optionName);
      map.set(pref.categoryCode, group);
    }
    return Array.from(map.entries());
  }, [profile?.preferences, isLoggedIn]);

  const stats = useMemo(() => {
    const rides = isLoggedIn ? (profile?.rides ?? []) : [];
    let hosted = 0;
    let ongoing = 0;
    let upcoming = 0;
    let completed = 0;
    let totalKm = 0;

    for (const r of rides) {
      if (profile && r.creatorId === profile.id) hosted += 1;
      if (r.status === "active") ongoing += 1;
      else if (r.status === "planned") upcoming += 1;
      else if (r.status === "completed") completed += 1;
      totalKm += r.distanceKm ?? 0;
    }

    return {
      all: rides.length,
      hosted,
      ongoing,
      upcoming,
      completed,
      totalKm,
    };
  }, [profile, isLoggedIn]);

  const visibleRides = useMemo(() => {
    if (!isLoggedIn) return [];
    const rides = profile?.rides ?? [];
    if (activeTab === "all") return rides;
    return rides.filter((r) => r.status === activeTab);
  }, [profile?.rides, activeTab, isLoggedIn]);

  const isLoading =
    !isHydrated ||
    (!resolvedRiderId && isLoadingRides) ||
    (Boolean(resolvedRiderId) && isLoadingProfile && !isProfileError);

  if (isLoading) {
    return (
      <main className="mx-auto max-w-6xl space-y-6 px-4 py-9 sm:px-6">
        <div className="h-4 w-36 animate-pulse rounded bg-white/[0.07]" />
        <div className="h-48 animate-pulse rounded-3xl border border-white/[0.08] bg-[#0f1118]" />
      </main>
    );
  }

  if (!profile) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <div className="flex flex-col items-center rounded-3xl border border-white/[0.08] bg-[#0f1118] px-6 py-14 text-center shadow-2xl">
          <Compass className="h-11 w-11 text-orange-400/80" />
          <h1 className="mt-4 font-display text-2xl font-bold text-white">
            Rider not found
          </h1>
          <p className="mt-1.5 max-w-md text-sm text-slate-400">
            We couldn&apos;t find a rider matching{" "}
            <span className="font-mono text-slate-200">
              @{normalizedUsername || rawParam}
            </span>
            .
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-orange-500 to-amber-500 px-5 py-2.5 text-xs font-bold text-zinc-950 shadow-lg shadow-orange-500/20 transition hover:brightness-110"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Explore Trips</span>
          </Link>
        </div>
      </main>
    );
  }

  const isOwnProfile = Boolean(currentRider && currentRider.id === profile.id);
  const displayTitle = profile.displayName || `@${profile.username}`;
  const initials = displayTitle.replace(/^@/, "").slice(0, 2).toUpperCase();

  // Logged-Out Guest View: Minimal profile summary only (no rides or Ride DNA)
  if (!isLoggedIn) {
    return (
      <main className="mx-auto max-w-xl space-y-6 px-4 py-12 sm:px-6">
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 transition hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Explore Trips</span>
          </Link>
        </div>

        <section className="space-y-5 rounded-3xl border border-white/[0.12] bg-[#0f1118] p-7 shadow-2xl">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setIsAvatarEnlarged(true)}
              title="Click to enlarge avatar"
              className="group relative shrink-0 rounded-full focus:outline-none"
            >
              {profile.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={profile.avatarUrl}
                  alt={displayTitle}
                  className="h-20 w-20 rounded-full border-2 border-orange-400/65 object-cover shadow-xl transition group-hover:brightness-90"
                />
              ) : (
                <div className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-orange-400/50 bg-orange-500/15 font-display text-2xl font-bold text-orange-300">
                  {initials}
                </div>
              )}
              <span className="absolute right-0 bottom-0 flex h-6 w-6 items-center justify-center rounded-full border border-white/20 bg-[#090b10] text-slate-200 opacity-0 transition group-hover:opacity-100">
                <ZoomIn className="h-3.5 w-3.5" />
              </span>
            </button>

            <div className="min-w-0 space-y-1">
              <h1 className="truncate font-display text-2xl font-bold text-white">
                {displayTitle}
              </h1>
              <div className="font-mono text-sm text-emerald-300">
                @{profile.username}
              </div>
            </div>
          </div>

          <div className="space-y-2.5 rounded-2xl border border-white/[0.07] bg-[#090b10] p-4 text-sm text-slate-300">
            <div className="flex items-center gap-2.5">
              <Bike className="h-4 w-4 shrink-0 text-orange-400" />
              <span>{profile.bikeModel || "Motorcycle not listed"}</span>
            </div>
            {profile.createdAt ? (
              <div className="flex items-center gap-2.5 text-slate-400">
                <Calendar className="h-4 w-4 shrink-0 text-slate-500" />
                <span>
                  Member since{" "}
                  {new Date(profile.createdAt).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </span>
              </div>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-orange-500/20 bg-orange-500/[0.06] px-4 py-3 text-xs text-slate-300">
            <span>
              Sign in to view @{profile.username}&apos;s rides &amp; Ride DNA.
            </span>
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 px-3.5 py-1.5 font-bold text-zinc-950 transition hover:bg-orange-400"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>Log In</span>
            </Link>
          </div>
        </section>

        <AvatarLightboxModal
          isOpen={isAvatarEnlarged}
          avatarUrl={profile.avatarUrl}
          displayName={displayTitle}
          username={profile.username}
          onClose={() => setIsAvatarEnlarged(false)}
        />
      </main>
    );
  }

  // Logged-In Full Profile View
  return (
    <main className="mx-auto max-w-6xl space-y-7 px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 transition hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Explore Trips</span>
        </Link>

        {isOwnProfile && !isEditingOwnProfile ? (
          <button
            type="button"
            onClick={() => setIsEditingOwnProfile(true)}
            className="inline-flex items-center gap-1.5 rounded-2xl border border-orange-400/40 bg-orange-500/10 px-3.5 py-1.5 text-xs font-semibold text-orange-200 transition hover:border-orange-400 hover:bg-orange-500/20"
          >
            <Pencil className="h-3.5 w-3.5" />
            <span>Edit My Profile</span>
          </button>
        ) : !isOwnProfile ? (
          <FriendActionButton
            targetRiderId={profile.id}
            targetUsername={profile.username}
          />
        ) : null}
      </div>

      {/* Hero Rider Banner (View & Direct In-Place Editing via RiderProfileEditor) */}
      <section
        className={`relative overflow-hidden rounded-3xl border bg-gradient-to-br from-[#151a2a] via-[#0f121b] to-[#090b10] p-6 shadow-2xl sm:p-8 ${
          isEditingOwnProfile ? "border-orange-500/35" : "border-white/[0.09]"
        }`}
      >
        <div className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-orange-500/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-emerald-500/10 blur-3xl" />

        {isOwnProfile && isEditingOwnProfile && currentRider ? (
          <RiderProfileEditor
            rider={currentRider}
            onCancel={() => setIsEditingOwnProfile(false)}
            onSaved={() => setIsEditingOwnProfile(false)}
          />
        ) : (
          <div className="relative flex flex-col justify-between gap-7 lg:flex-row lg:items-center">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={() => setIsAvatarEnlarged(true)}
                title="Click to enlarge avatar"
                className="group relative h-24 w-24 shrink-0 rounded-full focus:outline-none"
              >
                {profile.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={profile.avatarUrl}
                    alt={displayTitle}
                    className="h-24 w-24 rounded-full border-2 border-orange-400/65 object-cover shadow-2xl transition group-hover:brightness-90"
                  />
                ) : (
                  <div className="flex h-24 w-24 items-center justify-center rounded-full border-2 border-orange-400/50 bg-orange-500/15 font-display text-3xl font-bold text-orange-300 shadow-2xl">
                    {initials}
                  </div>
                )}
                <span className="absolute right-0.5 bottom-0.5 flex h-7 w-7 items-center justify-center rounded-full border border-white/20 bg-[#090b10] text-slate-200 opacity-0 shadow-md transition group-hover:opacity-100">
                  <ZoomIn className="h-3.5 w-3.5" />
                </span>
              </button>

              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
                    {displayTitle}
                  </h1>
                  <span className="rounded-full border border-emerald-500/35 bg-emerald-500/12 px-3 py-0.5 font-mono text-xs font-semibold text-emerald-300">
                    @{profile.username}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400 sm:text-sm">
                  <span className="inline-flex items-center gap-1.5 font-medium text-slate-200">
                    <Bike className="h-4 w-4 text-orange-400" />
                    {profile.bikeModel || "Pack Rider"}
                  </span>

                  {profile.createdAt ? (
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-slate-500" />
                      Member since{" "}
                      {new Date(profile.createdAt).toLocaleDateString("en-US", {
                        month: "short",
                        year: "numeric",
                      })}
                    </span>
                  ) : null}
                </div>
              </div>
            </div>

            {/* 4-Card Rider Telemetry */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:w-[360px] lg:grid-cols-2">
              <div className="rounded-2xl border border-orange-500/25 bg-orange-500/[0.07] p-3.5">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-orange-300">
                  <Compass className="h-3.5 w-3.5" />
                  <span>Hosted</span>
                </div>
                <div className="mt-1 font-display text-2xl font-bold text-white">
                  {stats.hosted}
                </div>
                <div className="text-[10px] text-slate-400">Pack routes led</div>
              </div>

              <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.07] p-3.5">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-300">
                  <Flame className="h-3.5 w-3.5" />
                  <span>Active &amp; Next</span>
                </div>
                <div className="mt-1 font-display text-2xl font-bold text-white">
                  {stats.ongoing + stats.upcoming}
                </div>
                <div className="text-[10px] text-slate-400">
                  Ongoing / upcoming
                </div>
              </div>

              <div className="rounded-2xl border border-sky-500/25 bg-sky-500/[0.07] p-3.5">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-sky-300">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Completed</span>
                </div>
                <div className="mt-1 font-display text-2xl font-bold text-white">
                  {stats.completed}
                </div>
                <div className="text-[10px] text-slate-400">
                  Logged expeditions
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3.5">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-300">
                  <Route className="h-3.5 w-3.5 text-orange-400" />
                  <span>Mapped KMs</span>
                </div>
                <div className="mt-1 font-display text-2xl font-bold text-white">
                  {stats.totalKm.toLocaleString()}
                </div>
                <div className="text-[10px] text-slate-400">
                  Across pack rides
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Riding Style / Ride DNA */}
      {groupedPreferences.length > 0 ? (
        <section className="space-y-4 rounded-3xl border border-white/[0.08] bg-[#0f1118]/95 p-6 sm:p-8">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-emerald-400" />
            <h2 className="font-display text-xl font-bold text-white">
              Riding Style &amp; DNA
            </h2>
            <span className="rounded-full bg-white/10 px-2.5 py-0.5 font-mono text-xs text-slate-200">
              {profile.preferences.length}
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {groupedPreferences.map(([catCode, group]) => (
              <div
                key={catCode}
                className="rounded-2xl border border-white/[0.07] bg-[#090b10] p-4"
              >
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  {group.categoryName}
                </div>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {group.items.map((item) => (
                    <span
                      key={item}
                      className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-200"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {/* Rider's Trips & Expeditions */}
      <section className="space-y-5 rounded-3xl border border-white/[0.08] bg-[#0f1118]/95 p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              Pack Expeditions &amp; Rides
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Trips hosted or joined by @{profile.username}.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-white/[0.08] bg-[#090b10] p-1.5">
            {(
              [
                { id: "all", label: "All", count: stats.all },
                { id: "active", label: "Ongoing", count: stats.ongoing },
                { id: "planned", label: "Upcoming", count: stats.upcoming },
                { id: "completed", label: "Completed", count: stats.completed },
              ] as const
            ).map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? "bg-gradient-to-r from-orange-500 to-amber-500 text-zinc-950 shadow"
                      : "text-slate-300 hover:bg-white/[0.05] hover:text-white"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.2 font-mono text-[10px] ${
                      active
                        ? "bg-black/20 text-zinc-950"
                        : "bg-white/[0.07] text-slate-400"
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {visibleRides.length === 0 ? (
          <div className="rounded-2xl border border-white/[0.06] bg-[#090b10] p-10 text-center text-sm text-slate-400">
            No {activeTab === "all" ? "" : `${activeTab} `}trips recorded yet.
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {visibleRides.map((ride) => {
              const badge = STATUS_BADGE[ride.status] ?? {
                label: ride.status,
                className: "border-white/15 bg-white/5 text-slate-300",
              };
              const isHost = ride.creatorId === profile.id;

              return (
                <article
                  key={ride.id}
                  onClick={() => setDetailRideId(ride.id)}
                  onKeyDown={(e) => {
                    if (
                      e.target === e.currentTarget &&
                      (e.key === "Enter" || e.key === " ")
                    ) {
                      e.preventDefault();
                      setDetailRideId(ride.id);
                    }
                  }}
                  tabIndex={0}
                  className="group flex cursor-pointer flex-col justify-between rounded-2xl border border-white/[0.07] bg-[#090b10] p-5 transition hover:border-white/18 hover:bg-[#0d1018] focus:outline-none focus-visible:border-orange-400/70"
                >
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            isHost
                              ? "border border-orange-500/35 bg-orange-500/15 text-orange-300"
                              : "bg-white/[0.07] uppercase text-slate-300"
                          }`}
                        >
                          {isHost ? "(Host)" : "Joined"}
                        </span>
                      </div>

                      {ride.distanceKm ? (
                        <span className="rounded-lg border border-white/10 bg-[#141824] px-2 py-0.5 font-mono text-[11px] font-bold text-white">
                          {ride.distanceKm.toLocaleString()} KM
                        </span>
                      ) : null}
                    </div>

                    <h3 className="font-display text-base font-bold text-white transition group-hover:text-orange-300">
                      {ride.title}
                    </h3>

                    {ride.routeSummary ? (
                      <div className="flex items-center gap-1.5 font-mono text-xs text-emerald-300/95">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                        <span className="truncate">{ride.routeSummary}</span>
                      </div>
                    ) : null}
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-3 text-xs text-slate-400">
                    <div className="flex items-center gap-3">
                      <span className="inline-flex items-center gap-1 font-mono text-[11px]">
                        <Calendar className="h-3 w-3 text-slate-500" />
                        {new Date(ride.startTime).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono text-[11px]">
                        <Users className="h-3 w-3 text-slate-500" />
                        {ride.participantCount}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] capitalize">
                        <Gauge className="h-3 w-3 text-orange-400" />
                        {ride.rideStyle}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setDetailRideId(ride.id);
                      }}
                      className="rounded-xl border border-white/12 bg-white/[0.05] px-3 py-1 text-[11px] font-semibold text-white transition hover:border-orange-400/50 hover:bg-white/[0.1]"
                    >
                      {ride.status === "planned" && !ride.joinedByMe
                        ? "View & Join"
                        : "View Stops"}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <AvatarLightboxModal
        isOpen={isAvatarEnlarged}
        avatarUrl={profile.avatarUrl}
        displayName={displayTitle}
        username={profile.username}
        onClose={() => setIsAvatarEnlarged(false)}
      />

      {detailRideId !== null ? (
        <TripDetailModal
          rideId={detailRideId}
          onClose={() => setDetailRideId(null)}
        />
      ) : null}
    </main>
  );
}
