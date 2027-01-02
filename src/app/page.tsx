"use client";

import { Compass } from "lucide-react";
import { useDeferredValue, useMemo, useState } from "react";
import { useGetPreferencesCatalogQuery } from "@/api/preferences.api";
import { useGetRidesQuery } from "@/api/rides.api";
import { HomeHero } from "@/components/home/HomeHero";
import { PostRideModal } from "@/components/home/PostRideModal";
import { PreferenceFilterBar } from "@/components/home/PreferenceFilterBar";
import { RideCard } from "@/components/home/RideCard";
import { TripDetailModal } from "@/components/home/TripDetailModal";
import { TripStatusTabs } from "@/components/home/TripStatusTabs";
import { useAuthSession } from "@/hooks/useAuthSession";
import type { TripFilterTab } from "@/types/ride";

export default function HomePage() {
  const { rider, isHydrated } = useAuthSession();
  const { data: catalogData } = useGetPreferencesCatalogQuery();
  const {
    data: allRides = [],
    isLoading: isLoadingRides,
    isError: isRidesError,
    refetch: refetchRides,
  } = useGetRidesQuery(
    {
      status: "all",
    },
    { skip: !isHydrated }
  );

  const [activeTab, setActiveTab] = useState<TripFilterTab>("all");
  const [selectedOptionCode, setSelectedOptionCode] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [onlyMatchingRiderDna, setOnlyMatchingRiderDna] =
    useState<boolean>(false);
  const [onlyMyTrips, setOnlyMyTrips] = useState<boolean>(false);
  const [onlyFriendsTrips, setOnlyFriendsTrips] = useState<boolean>(false);
  const [recommendedSort, setRecommendedSort] = useState<boolean>(false);
  const [isPostModalOpen, setIsPostModalOpen] = useState<boolean>(false);
  const [detailRideId, setDetailRideId] = useState<number | null>(null);

  // Defer text search filtering so typing stays 60fps smooth
  const deferredSearch = useDeferredValue(searchQuery.trim().toLowerCase());

  const riderOptionCodes = useMemo(
    () => new Set((rider?.preferences ?? []).map((p) => p.optionCode)),
    [rider?.preferences]
  );

  // Compute pack telemetry counts in a single pass
  const telemetry = useMemo(() => {
    let ongoing = 0;
    let upcoming = 0;
    let completed = 0;
    let totalKm = 0;

    for (const ride of allRides) {
      if (ride.status === "active") ongoing += 1;
      else if (ride.status === "planned") upcoming += 1;
      else if (ride.status === "completed") completed += 1;
      totalKm += ride.distanceKm ?? 0;
    }

    return {
      ongoing,
      upcoming,
      completed,
      all: allRides.length,
      totalKm,
    };
  }, [allRides]);

  // Zero-latency client-side filtering across status tabs, Level 2 tags, Ride DNA, and search
  const filteredRides = useMemo(() => {
    const matches = allRides.filter((ride) => {
      if (activeTab !== "all" && ride.status !== activeTab) {
        return false;
      }
      if (selectedOptionCode && !ride.tags.includes(selectedOptionCode)) {
        return false;
      }
      if (
        onlyMatchingRiderDna &&
        riderOptionCodes.size > 0 &&
        !ride.tags.some((t) => riderOptionCodes.has(t))
      ) {
        return false;
      }
      if (
        onlyMyTrips &&
        rider &&
        !(ride.joinedByMe || ride.creatorId === rider.id)
      ) {
        return false;
      }
      if (
        onlyFriendsTrips &&
        rider &&
        !(ride.hostedByFriend || (ride.joinedFriendCount ?? 0) > 0)
      ) {
        return false;
      }
      if (deferredSearch) {
        const haystack = [
          ride.title,
          ride.routeSummary ?? "",
          ride.description ?? "",
          ride.rideStyle,
          ...ride.tags,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(deferredSearch)) {
          return false;
        }
      }
      return true;
    });

    if (!recommendedSort) {
      return matches;
    }

    const statusTier = (s: string) =>
      s === "active" ? 1 : s === "planned" ? 2 : 3;
    const scoreRide = (r: (typeof allRides)[number]) => {
      const friendHostBoost = r.hostedByFriend ? 50 : 0;
      const friendJoinBoost = (r.joinedFriendCount ?? 0) * 25;
      const dnaBoost =
        riderOptionCodes.size > 0
          ? r.tags.filter((t) => riderOptionCodes.has(t)).length * 10
          : 0;
      return friendHostBoost + friendJoinBoost + dnaBoost;
    };

    return [...matches].sort((a, b) => {
      const tierDiff = statusTier(a.status) - statusTier(b.status);
      if (tierDiff !== 0) return tierDiff;
      const scoreDiff = scoreRide(b) - scoreRide(a);
      if (scoreDiff !== 0) return scoreDiff;
      return 0;
    });
  }, [
    allRides,
    activeTab,
    selectedOptionCode,
    onlyMatchingRiderDna,
    onlyMyTrips,
    onlyFriendsTrips,
    recommendedSort,
    rider,
    riderOptionCodes,
    deferredSearch,
  ]);

  const resetFilters = () => {
    setSelectedOptionCode("");
    setSearchQuery("");
    setOnlyMatchingRiderDna(false);
    setOnlyMyTrips(false);
    setOnlyFriendsTrips(false);
    setRecommendedSort(false);
  };

  return (
    <main className="mx-auto max-w-6xl space-y-7 px-4 py-8 sm:px-6 sm:py-10">
      <HomeHero
        rider={rider}
        isLoading={isLoadingRides}
        onOpenPostRide={() => setIsPostModalOpen(true)}
        counts={{
          ongoing: telemetry.ongoing,
          upcoming: telemetry.upcoming,
          completed: telemetry.completed,
          totalKm: telemetry.totalKm,
        }}
      />

      <div className="space-y-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="font-display text-xl font-bold text-white sm:text-2xl">
              Pack Trips &amp; Expeditions
            </h2>
            <p className="text-xs text-slate-400 sm:text-sm">
              Switch between live ongoing packs, upcoming runs, and completed routes.
            </p>
          </div>

          <TripStatusTabs
            activeTab={activeTab}
            isLoading={isLoadingRides}
            counts={{
              all: telemetry.all,
              active: telemetry.ongoing,
              planned: telemetry.upcoming,
              completed: telemetry.completed,
            }}
            onChange={setActiveTab}
          />
        </div>

        <PreferenceFilterBar
          categories={catalogData?.categories ?? []}
          searchQuery={searchQuery}
          selectedOptionCode={selectedOptionCode}
          onlyMatchingRiderDna={onlyMatchingRiderDna}
          onlyMyTrips={onlyMyTrips}
          onlyFriendsTrips={onlyFriendsTrips}
          recommendedSort={recommendedSort}
          hasRiderDna={riderOptionCodes.size > 0}
          isLoggedIn={Boolean(rider)}
          onSearchChange={setSearchQuery}
          onSelectOptionCode={setSelectedOptionCode}
          onToggleMatchRiderDna={() => setOnlyMatchingRiderDna((prev) => !prev)}
          onToggleMyTrips={() => setOnlyMyTrips((prev) => !prev)}
          onToggleFriendsTrips={() => setOnlyFriendsTrips((prev) => !prev)}
          onToggleRecommendedSort={() => setRecommendedSort((prev) => !prev)}
          onResetFilters={resetFilters}
        />
      </div>

      {/* Trip Cards Grid */}
      {isLoadingRides ? (
        <div className="grid gap-5 md:grid-cols-2">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="h-56 animate-pulse rounded-3xl border border-white/[0.06] bg-[#0f1118]"
            />
          ))}
        </div>
      ) : isRidesError ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-rose-500/30 bg-rose-500/10 px-6 py-12 text-center">
          <Compass className="h-10 w-10 text-rose-400" />
          <h3 className="mt-3 font-display text-lg font-bold text-white">
            Could not load trips from the backend
          </h3>
          <p className="mt-1 max-w-md text-xs text-slate-300 sm:text-sm">
            The backend may still be waking up on Render. Click retry to fetch ongoing,
            upcoming, and completed trips.
          </p>
          <button
            type="button"
            onClick={() => void refetchRides()}
            className="mt-5 rounded-2xl bg-orange-500 px-5 py-2 text-xs font-bold text-zinc-950 transition hover:bg-orange-400"
          >
            Retry Loading Trips
          </button>
        </div>
      ) : filteredRides.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-white/[0.08] bg-[#0f1118]/90 px-6 py-14 text-center">
          <Compass className="h-10 w-10 text-orange-400/70" />
          <h3 className="mt-3 font-display text-lg font-bold text-white">
            No trips match these filters
          </h3>
          <p className="mt-1 max-w-md text-xs text-slate-400 sm:text-sm">
            Try switching the status tab or clearing your tag/search filters to see
            more routes.
          </p>
          <button
            type="button"
            onClick={() => {
              setActiveTab("all");
              resetFilters();
            }}
            className="mt-5 rounded-2xl bg-white/10 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/15"
          >
            Show All Trips
          </button>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {filteredRides.map((ride) => (
            <RideCard
              key={ride.id}
              ride={ride}
              currentRiderId={rider?.id ?? null}
              activeOptionCode={selectedOptionCode}
              riderOptionCodes={riderOptionCodes}
              onSelectTag={setSelectedOptionCode}
              onOpenDetail={setDetailRideId}
            />
          ))}
        </div>
      )}

      {isPostModalOpen ? (
        <PostRideModal
          categories={catalogData?.categories ?? []}
          onClose={() => setIsPostModalOpen(false)}
          onCreated={(newRideId) => {
            setIsPostModalOpen(false);
            setActiveTab("planned");
            setDetailRideId(newRideId);
          }}
        />
      ) : null}

      {detailRideId !== null ? (
        <TripDetailModal
          rideId={detailRideId}
          onClose={() => setDetailRideId(null)}
        />
      ) : null}
    </main>
  );
}
