"use client";

import {
  ArrowLeft,
  AtSign,
  Bike,
  Calendar,
  Check,
  CheckCircle2,
  Compass,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  Sparkles,
  X,
  XCircle,
  ZoomIn,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { extractApiErrorMessage } from "@/api/client";
import {
  useCreateCategoryPreferenceOptionMutation,
  useGetPreferencesCatalogQuery,
} from "@/api/preferences.api";
import { useGetRidesQuery } from "@/api/rides.api";
import {
  useReplaceCurrentRiderPreferencesMutation,
  useUpdateCurrentRiderMutation,
} from "@/api/riders.api";
import { PostRideModal } from "@/components/home/PostRideModal";
import { TripDetailModal } from "@/components/home/TripDetailModal";
import { AvatarLightboxModal } from "@/components/profile/AvatarLightboxModal";
import { AvatarPicker } from "@/components/profile/AvatarPicker";
import { POPULAR_MOTORCYCLES } from "@/config/avatars";
import { useAuthSession } from "@/hooks/useAuthSession";
import { useDebouncedUsernameCheck } from "@/hooks/useDebouncedUsernameCheck";

export default function ProfilePage() {
  const router = useRouter();
  const { token, rider, isHydrated, isLoadingRider, notify } = useAuthSession();
  const { data: catalogData } = useGetPreferencesCatalogQuery();
  const { data: allRides = [], isLoading: isLoadingRides } = useGetRidesQuery(
    { status: "all" },
    { skip: !rider }
  );

  const [updateRider, { isLoading: isSavingProfile }] =
    useUpdateCurrentRiderMutation();
  const [replacePreferences, { isLoading: isSavingPrefs }] =
    useReplaceCurrentRiderPreferencesMutation();
  const [createCustomOption, { isLoading: isAddingCustom }] =
    useCreateCategoryPreferenceOptionMutation();

  const [isEditingProfile, setIsEditingProfile] = useState<boolean>(false);
  const [isEditingStyle, setIsEditingStyle] = useState<boolean>(false);
  const [isAvatarEnlarged, setIsAvatarEnlarged] = useState<boolean>(false);
  const [isPostModalOpen, setIsPostModalOpen] = useState<boolean>(false);
  const [detailRideId, setDetailRideId] = useState<number | null>(null);

  const [username, setUsername] = useState<string>("");
  const [displayName, setDisplayName] = useState<string>("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [bikeModel, setBikeModel] = useState<string>("");
  const [selectedOptionIds, setSelectedOptionIds] = useState<Set<number>>(
    () => new Set()
  );
  const [customInputs, setCustomInputs] = useState<Record<string, string>>({});

  useEffect(() => {
    if (isHydrated && !token) {
      router.replace("/login");
    }
  }, [isHydrated, token, router]);

  const riderKey = rider
    ? `${rider.id}:${rider.username}:${rider.displayName ?? ""}:${rider.avatarUrl ?? ""}:${rider.bikeModel ?? ""}:${rider.preferences.length}`
    : "empty";
  const [lastSyncedKey, setLastSyncedKey] = useState<string>("");
  if (rider && riderKey !== lastSyncedKey) {
    setLastSyncedKey(riderKey);
    setUsername(rider.username);
    setDisplayName(rider.displayName ?? "");
    setAvatarUrl(rider.avatarUrl);
    setBikeModel(rider.bikeModel ?? "");
    setSelectedOptionIds(new Set(rider.preferences.map((p) => p.optionId)));
  }

  const usernameCheck = useDebouncedUsernameCheck(username, rider?.username);

  const groupedPreferences = useMemo(() => {
    const map = new Map<string, { categoryName: string; items: string[] }>();
    for (const pref of rider?.preferences ?? []) {
      const group = map.get(pref.categoryCode) ?? {
        categoryName: pref.categoryName,
        items: [],
      };
      group.items.push(pref.optionName);
      map.set(pref.categoryCode, group);
    }
    return Array.from(map.entries());
  }, [rider?.preferences]);

  const myRidesByStatus = useMemo(() => {
    if (!rider) {
      return { active: [], planned: [], completed: [] };
    }
    const mine = allRides.filter(
      (r) => r.joinedByMe || r.creatorId === rider.id
    );
    return {
      active: mine.filter((r) => r.status === "active"),
      planned: mine.filter((r) => r.status === "planned"),
      completed: mine.filter((r) => r.status === "completed"),
    };
  }, [allRides, rider]);

  const totalMyRides =
    myRidesByStatus.active.length +
    myRidesByStatus.planned.length +
    myRidesByStatus.completed.length;

  const handleCancelProfileEdit = () => {
    if (rider) {
      setUsername(rider.username);
      setDisplayName(rider.displayName ?? "");
      setAvatarUrl(rider.avatarUrl);
      setBikeModel(rider.bikeModel ?? "");
    }
    setIsEditingProfile(false);
  };

  const handleSaveProfile = async () => {
    if (!rider || usernameCheck.status !== "available") return;
    try {
      await updateRider({
        username: username.trim(),
        displayName: displayName.trim(),
        avatarUrl,
        bikeModel: bikeModel.trim(),
      }).unwrap();
      setIsEditingProfile(false);
      notify({
        kind: "success",
        text: "Profile & avatar updated.",
      });
    } catch (err) {
      notify({
        kind: "error",
        text: extractApiErrorMessage(err, "Failed to update profile."),
      });
    }
  };

  const handleSaveStyle = async () => {
    if (!rider) return;
    try {
      await replacePreferences({
        optionIds: Array.from(selectedOptionIds),
      }).unwrap();
      setIsEditingStyle(false);
      notify({
        kind: "success",
        text: "Riding style preferences saved.",
      });
    } catch (err) {
      notify({
        kind: "error",
        text: extractApiErrorMessage(err, "Failed to update preferences."),
      });
    }
  };

  const handleAddCustomTag = async (categoryCode: string) => {
    const name = (customInputs[categoryCode] ?? "").trim();
    if (!name) return;
    try {
      const created = await createCustomOption({
        categoryCode,
        payload: { name },
      }).unwrap();
      setCustomInputs((prev) => ({ ...prev, [categoryCode]: "" }));
      setSelectedOptionIds((prev) => new Set(prev).add(created.id));
      notify({
        kind: "success",
        text: `Added "${created.name}". Click Save Riding Style to apply.`,
      });
    } catch (err) {
      notify({
        kind: "error",
        text: extractApiErrorMessage(err, "Could not add custom preference."),
      });
    }
  };

  if (isLoadingRider || !rider) {
    return (
      <main className="mx-auto flex max-w-5xl items-center justify-center px-4 py-24">
        <Loader2 className="h-7 w-7 animate-spin text-orange-400" />
      </main>
    );
  }

  const initials = (rider.displayName || rider.username || "RP")
    .slice(0, 2)
    .toUpperCase();

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-9 sm:px-6">
      <div>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 transition hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Explore Trips</span>
        </Link>
      </div>

      {/* Rider Profile Card (View & In-Place Edit) */}
      <section
        className={`relative overflow-hidden rounded-3xl border bg-gradient-to-br from-[#131724] via-[#0f121b] to-[#090b10] p-6 shadow-2xl sm:p-8 ${
          isEditingProfile ? "border-orange-500/35" : "border-white/[0.09]"
        }`}
      >
        {!isEditingProfile ? (
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4 sm:gap-5">
              <button
                type="button"
                onClick={() => setIsAvatarEnlarged(true)}
                title="Click to enlarge avatar"
                className="group relative shrink-0 rounded-full focus:outline-none"
              >
                {rider.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={rider.avatarUrl}
                    alt={rider.displayName ?? rider.username}
                    className="h-20 w-20 rounded-full border-2 border-orange-400/60 object-cover shadow-xl transition group-hover:brightness-90"
                  />
                ) : (
                  <div className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-orange-400/50 bg-orange-500/15 font-display text-2xl font-bold text-orange-300">
                    {initials}
                  </div>
                )}
                <span className="absolute right-0 bottom-0 flex h-6 w-6 items-center justify-center rounded-full border border-white/20 bg-[#090b10] text-slate-200 opacity-0 shadow transition group-hover:opacity-100">
                  <ZoomIn className="h-3.5 w-3.5" />
                </span>
              </button>

              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="font-display text-2xl font-bold text-white">
                    {rider.displayName || `@${rider.username}`}
                  </h1>
                  <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-xs font-semibold text-emerald-300">
                    @{rider.username}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-3.5 text-xs text-slate-400">
                  <span className="inline-flex items-center gap-1.5 text-slate-200">
                    <Bike className="h-3.5 w-3.5 text-orange-400" />
                    {rider.bikeModel || "No motorcycle added yet"}
                  </span>

                  {rider.createdAt ? (
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-slate-500" />
                      Member since{" "}
                      {new Date(rider.createdAt).toLocaleDateString("en-US", {
                        month: "short",
                        year: "numeric",
                      })}
                    </span>
                  ) : null}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsEditingProfile(true)}
              className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/[0.06] px-4 py-2.5 text-xs font-semibold text-white transition hover:border-orange-400/50 hover:bg-white/[0.1]"
            >
              <Pencil className="h-3.5 w-3.5 text-orange-400" />
              <span>Edit Profile &amp; Avatar</span>
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex items-center justify-between border-b border-white/[0.07] pb-4">
              <div>
                <h1 className="font-display text-lg font-bold text-white">
                  Edit Rider Profile &amp; Garage
                </h1>
                <p className="text-xs text-slate-400">
                  Update your avatar, handle, display name, or current motorcycle.
                </p>
              </div>

              <button
                type="button"
                onClick={handleCancelProfileEdit}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.05] px-3 py-1.5 text-xs font-semibold text-slate-300 transition hover:bg-white/[0.1] hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
                <span>Close</span>
              </button>
            </div>

            <AvatarPicker
              value={avatarUrl}
              fallbackInitials={initials}
              onChange={setAvatarUrl}
            />

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300">
                  Rider Handle
                </label>
                <div className="relative">
                  <AtSign className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full rounded-xl border border-white/12 bg-[#090b10] py-2.5 pr-9 pl-9 font-mono text-sm text-white outline-none transition focus:border-orange-400"
                  />
                  <div className="absolute top-1/2 right-3 -translate-y-1/2">
                    {usernameCheck.status === "available" ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    ) : usernameCheck.status === "taken" ||
                      usernameCheck.status === "invalid" ? (
                      <XCircle className="h-4 w-4 text-rose-400" />
                    ) : null}
                  </div>
                </div>
                <p
                  className={`text-[11px] ${
                    usernameCheck.status === "available"
                      ? "text-emerald-400"
                      : usernameCheck.status === "taken" ||
                          usernameCheck.status === "invalid"
                        ? "text-rose-400"
                        : "text-slate-500"
                  }`}
                >
                  {usernameCheck.message}
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300">
                  Display Name
                </label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full rounded-xl border border-white/12 bg-[#090b10] px-3.5 py-2.5 text-sm text-white outline-none transition focus:border-orange-400"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300">
                  Motorcycle
                </label>
                <input
                  type="text"
                  value={bikeModel}
                  onChange={(e) => setBikeModel(e.target.value)}
                  placeholder="e.g. Himalayan 450"
                  className="w-full rounded-xl border border-white/12 bg-[#090b10] px-3.5 py-2.5 text-sm text-white outline-none transition focus:border-orange-400"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-[11px] font-medium text-slate-500">
                Popular bikes:
              </span>
              {POPULAR_MOTORCYCLES.map((bike) => (
                <button
                  key={bike}
                  type="button"
                  onClick={() => setBikeModel(bike)}
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] transition ${
                    bikeModel === bike
                      ? "border-orange-400 bg-orange-500/20 text-orange-200"
                      : "border-white/10 bg-white/[0.03] text-slate-400 hover:border-white/20 hover:text-white"
                  }`}
                >
                  {bike}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-white/[0.07] pt-4">
              <button
                type="button"
                onClick={handleCancelProfileEdit}
                className="rounded-xl border border-white/12 px-4 py-2 text-xs font-semibold text-slate-300 transition hover:bg-white/[0.06]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSavingProfile || usernameCheck.status !== "available"}
                onClick={() => void handleSaveProfile()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 px-5 py-2 text-xs font-bold text-zinc-950 shadow-lg shadow-orange-500/20 transition hover:brightness-110 disabled:opacity-50"
              >
                <Check className="h-4 w-4" />
                <span>{isSavingProfile ? "Saving..." : "Save Changes"}</span>
              </button>
            </div>
          </div>
        )}
      </section>

      {/* My Rides Short Summary Section */}
      <section className="space-y-4 rounded-3xl border border-white/[0.08] bg-[#0f1118]/95 p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Compass className="h-4 w-4 text-orange-400" />
              <h2 className="font-display text-xl font-bold text-white">
                My Rides
              </h2>
              <span className="rounded-full bg-white/10 px-2.5 py-0.5 font-mono text-xs text-slate-200">
                {totalMyRides}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              Quick snapshot of your ongoing, upcoming, and completed pack trips.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setIsPostModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 px-3.5 py-1.5 text-xs font-bold text-zinc-950 shadow-md shadow-orange-500/20 transition hover:brightness-110"
            >
              <Plus className="h-3.5 w-3.5 stroke-[2.6]" />
              <span>Post a Ride</span>
            </button>
            <Link
              href="/"
              className="rounded-xl border border-white/12 bg-white/[0.04] px-3.5 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-orange-400/50 hover:text-white"
            >
              Explore All Trips
            </Link>
          </div>
        </div>

        {isLoadingRides ? (
          <div className="grid gap-3 sm:grid-cols-3">
            {[0, 1, 2].map((idx) => (
              <div
                key={idx}
                className="h-24 animate-pulse rounded-2xl border border-white/[0.06] bg-[#090b10]"
              />
            ))}
          </div>
        ) : totalMyRides === 0 ? (
          <div className="rounded-2xl border border-white/[0.06] bg-[#090b10] p-6 text-center text-sm text-slate-400">
            You haven&apos;t joined or hosted any rides yet. Head to{" "}
            <Link href="/" className="font-semibold text-orange-400 hover:underline">
              Explore Trips
            </Link>{" "}
            to join a pack.
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-3">
            {(
              [
                {
                  key: "active",
                  label: "Ongoing",
                  badgeClass: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
                  rides: myRidesByStatus.active,
                },
                {
                  key: "planned",
                  label: "Upcoming",
                  badgeClass: "border-orange-500/30 bg-orange-500/10 text-orange-300",
                  rides: myRidesByStatus.planned,
                },
                {
                  key: "completed",
                  label: "Completed",
                  badgeClass: "border-sky-500/30 bg-sky-500/10 text-sky-300",
                  rides: myRidesByStatus.completed,
                },
              ] as const
            ).map((group) => (
              <div
                key={group.key}
                className="space-y-2.5 rounded-2xl border border-white/[0.07] bg-[#090b10] p-4"
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${group.badgeClass}`}
                  >
                    {group.label}
                  </span>
                  <span className="font-mono text-xs text-slate-400">
                    {group.rides.length}
                  </span>
                </div>

                {group.rides.length === 0 ? (
                  <p className="py-2 text-xs text-slate-500">
                    No {group.label.toLowerCase()} rides.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {group.rides.map((ride) => (
                      <li key={ride.id}>
                        <button
                          type="button"
                          onClick={() => setDetailRideId(ride.id)}
                          className="w-full cursor-pointer rounded-xl border border-white/[0.06] bg-[#11141e] p-3 text-left transition hover:border-orange-400/40 hover:bg-[#151927]"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="line-clamp-1 text-xs font-semibold text-white">
                              {ride.title}
                            </span>
                            <span
                              className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                                ride.creatorId === rider.id
                                  ? "border border-orange-500/35 bg-orange-500/15 text-orange-300"
                                  : "bg-white/[0.07] font-medium text-slate-300"
                              }`}
                            >
                              {ride.creatorId === rider.id ? "(Host)" : "Joined"}
                            </span>
                          </div>
                          <div className="mt-1 flex items-center gap-1.5 text-[11px] text-slate-400">
                            <MapPin className="h-3 w-3 shrink-0 text-slate-500" />
                            <span className="truncate">
                              {ride.routeSummary || "Route TBD"}
                            </span>
                          </div>
                          <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-500">
                            <span>
                              {new Date(ride.startTime).toLocaleDateString(
                                "en-US",
                                {
                                  month: "short",
                                  day: "numeric",
                                  year: "numeric",
                                }
                              )}
                            </span>
                            {ride.distanceKm ? (
                              <span className="font-mono text-slate-400">
                                {ride.distanceKm} km
                              </span>
                            ) : null}
                          </div>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Riding Style Section */}
      <section className="space-y-5 rounded-3xl border border-white/[0.08] bg-[#0f1118]/95 p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-emerald-400" />
              <h2 className="font-display text-xl font-bold text-white">
                Your Riding Style
              </h2>
              <span className="rounded-full bg-white/10 px-2.5 py-0.5 font-mono text-xs text-slate-200">
                {rider.preferences.length}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              Roads, distances, and pace that match you with the right pack trips.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {isEditingStyle ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedOptionIds(
                      new Set(rider.preferences.map((p) => p.optionId))
                    );
                    setIsEditingStyle(false);
                  }}
                  className="rounded-xl border border-white/12 px-3.5 py-2 text-xs font-medium text-slate-300 hover:bg-white/[0.06]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isSavingPrefs}
                  onClick={() => void handleSaveStyle()}
                  className="rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-50"
                >
                  {isSavingPrefs ? "Saving..." : "Save Riding Style"}
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setIsEditingStyle(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.05] px-4 py-2 text-xs font-semibold text-white transition hover:border-emerald-400/50 hover:bg-white/[0.1]"
              >
                <Pencil className="h-3.5 w-3.5 text-emerald-400" />
                <span>Tune Style &amp; Add Tags</span>
              </button>
            )}
          </div>
        </div>

        {!isEditingStyle ? (
          groupedPreferences.length === 0 ? (
            <div className="rounded-2xl border border-white/[0.06] bg-[#090b10] p-6 text-center text-sm text-slate-400">
              No riding preferences selected yet. Click{" "}
              <strong className="text-white">Tune Style &amp; Add Tags</strong> to
              pick your favorite roads.
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {groupedPreferences.map(([catCode, group]) => (
                <div
                  key={catCode}
                  className="rounded-2xl border border-white/[0.07] bg-[#090b10] p-4"
                >
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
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
          )
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {(catalogData?.categories ?? []).map((cat) => (
              <div
                key={cat.id}
                className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#090b10] p-4"
              >
                <div>
                  <h3 className="text-sm font-semibold text-white">
                    {cat.name}
                  </h3>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {cat.options.map((opt) => {
                      const selected = selectedOptionIds.has(opt.id);
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            setSelectedOptionIds((prev) => {
                              const next = new Set(prev);
                              if (next.has(opt.id)) next.delete(opt.id);
                              else next.add(opt.id);
                              return next;
                            })
                          }
                          className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                            selected
                              ? "border-emerald-400 bg-emerald-500/20 text-emerald-200"
                              : "border-white/10 bg-[#131722] text-slate-300 hover:border-white/25"
                          }`}
                        >
                          {opt.name}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="mt-4 flex gap-2 border-t border-white/[0.06] pt-3">
                  <input
                    type="text"
                    value={customInputs[cat.code] ?? ""}
                    onChange={(e) =>
                      setCustomInputs((prev) => ({
                        ...prev,
                        [cat.code]: e.target.value,
                      }))
                    }
                    placeholder={`Add custom ${cat.name.toLowerCase()}...`}
                    className="flex-1 rounded-xl border border-white/10 bg-[#121622] px-3 py-1.5 text-xs text-white outline-none focus:border-emerald-400"
                  />
                  <button
                    type="button"
                    disabled={isAddingCustom}
                    onClick={() => void handleAddCustomTag(cat.code)}
                    className="inline-flex items-center gap-1 rounded-xl border border-white/12 bg-white/[0.06] px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/[0.12]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <AvatarLightboxModal
        isOpen={isAvatarEnlarged}
        avatarUrl={rider.avatarUrl}
        displayName={rider.displayName || `@${rider.username}`}
        username={rider.username}
        onClose={() => setIsAvatarEnlarged(false)}
      />

      {isPostModalOpen ? (
        <PostRideModal
          categories={catalogData?.categories ?? []}
          onClose={() => setIsPostModalOpen(false)}
          onCreated={(newRideId) => {
            setIsPostModalOpen(false);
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
