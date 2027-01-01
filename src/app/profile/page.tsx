"use client";

import {
  ArrowLeft,
  AtSign,
  Bike,
  Calendar,
  Check,
  CheckCircle2,
  Loader2,
  Pencil,
  Plus,
  Sparkles,
  X,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { extractApiErrorMessage } from "@/api/client";
import {
  useCreateCategoryPreferenceOptionMutation,
  useGetPreferencesCatalogQuery,
} from "@/api/preferences.api";
import {
  useReplaceCurrentRiderPreferencesMutation,
  useUpdateCurrentRiderMutation,
} from "@/api/riders.api";
import { AvatarPicker } from "@/components/profile/AvatarPicker";
import { POPULAR_MOTORCYCLES } from "@/config/avatars";
import { useAuthSession } from "@/hooks/useAuthSession";
import { useDebouncedUsernameCheck } from "@/hooks/useDebouncedUsernameCheck";

export default function ProfilePage() {
  const router = useRouter();
  const { token, rider, isHydrated, isLoadingRider, notify } = useAuthSession();
  const { data: catalogData } = useGetPreferencesCatalogQuery();

  const [updateRider, { isLoading: isSavingProfile }] =
    useUpdateCurrentRiderMutation();
  const [replacePreferences, { isLoading: isSavingPrefs }] =
    useReplaceCurrentRiderPreferencesMutation();
  const [createCustomOption, { isLoading: isAddingCustom }] =
    useCreateCategoryPreferenceOptionMutation();

  const [isEditingProfile, setIsEditingProfile] = useState<boolean>(false);
  const [isEditingDna, setIsEditingDna] = useState<boolean>(false);

  const [username, setUsername] = useState<string>("");
  const [displayName, setDisplayName] = useState<string>("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [bikeModel, setBikeModel] = useState<string>("");
  const [selectedOptionIds, setSelectedOptionIds] = useState<Set<string>>(
    () => new Set()
  );
  const [customInputs, setCustomInputs] = useState<Record<string, string>>({});

  useEffect(() => {
    if (isHydrated && !token) {
      router.replace("/login");
    }
  }, [isHydrated, token, router]);

  // Sync draft state whenever rider profile record updates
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

  const handleSaveDna = async () => {
    if (!rider) return;
    try {
      await replacePreferences({
        optionIds: Array.from(selectedOptionIds),
      }).unwrap();
      setIsEditingDna(false);
      notify({
        kind: "success",
        text: "Ride DNA preferences updated.",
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
        text: `Added custom preference "${created.name}". Click Save Ride DNA to persist.`,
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
    <main className="mx-auto max-w-5xl space-y-7 px-4 py-9 sm:px-6">
      <div className="flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 transition hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Ongoing &amp; Upcoming Trips</span>
        </Link>
      </div>

      {/* Complete Profile Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-white/[0.09] bg-gradient-to-br from-[#131724] via-[#0f121b] to-[#090b10] p-6 shadow-2xl sm:p-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4 sm:gap-5">
            {rider.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={rider.avatarUrl}
                alt={rider.displayName ?? rider.username}
                className="h-20 w-20 rounded-full border-2 border-orange-400/60 object-cover shadow-xl"
              />
            ) : (
              <div className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-orange-400/50 bg-orange-500/15 font-display text-2xl font-bold text-orange-300">
                {initials}
              </div>
            )}

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-2xl font-bold text-white">
                  {rider.displayName || `@${rider.username}`}
                </h1>
                <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-xs font-semibold text-emerald-300">
                  @{rider.username}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
                <span className="inline-flex items-center gap-1.5 text-slate-200">
                  <Bike className="h-3.5 w-3.5 text-orange-400" />
                  {rider.bikeModel || "No motorcycle added yet"}
                </span>

                {rider.createdAt ? (
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5 text-slate-500" />
                    Joined{" "}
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
            onClick={() => setIsEditingProfile((prev) => !prev)}
            className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/[0.06] px-4 py-2.5 text-xs font-semibold text-white transition hover:border-orange-400/50 hover:bg-white/[0.1]"
          >
            {isEditingProfile ? (
              <>
                <X className="h-3.5 w-3.5" />
                <span>Cancel Editing</span>
              </>
            ) : (
              <>
                <Pencil className="h-3.5 w-3.5 text-orange-400" />
                <span>Change Avatar &amp; Edit Profile</span>
              </>
            )}
          </button>
        </div>

        {/* Collapsible Avatar & Profile Editor */}
        {isEditingProfile ? (
          <div className="mt-7 space-y-5 border-t border-white/[0.08] pt-6">
            <AvatarPicker
              value={avatarUrl}
              fallbackInitials={initials}
              onChange={setAvatarUrl}
            />

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-300">
                  Rider Handle
                </label>
                <div className="relative">
                  <AtSign className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full rounded-xl border border-white/12 bg-[#090b10] py-2 pr-8 pl-8 font-mono text-sm text-white outline-none focus:border-orange-400"
                  />
                  <div className="absolute top-1/2 right-2.5 -translate-y-1/2">
                    {usernameCheck.status === "available" ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    ) : usernameCheck.status === "taken" ||
                      usernameCheck.status === "invalid" ? (
                      <XCircle className="h-4 w-4 text-rose-400" />
                    ) : null}
                  </div>
                </div>
                <p className="text-[11px] text-slate-400">
                  {usernameCheck.message}
                </p>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-300">
                  Display Name
                </label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full rounded-xl border border-white/12 bg-[#090b10] px-3 py-2 text-sm text-white outline-none focus:border-orange-400"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-300">
                  Motorcycle
                </label>
                <input
                  type="text"
                  value={bikeModel}
                  onChange={(e) => setBikeModel(e.target.value)}
                  placeholder="e.g. Himalayan 450"
                  className="w-full rounded-xl border border-white/12 bg-[#090b10] px-3 py-2 text-sm text-white outline-none focus:border-orange-400"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5">
                {POPULAR_MOTORCYCLES.map((bike) => (
                  <button
                    key={bike}
                    type="button"
                    onClick={() => setBikeModel(bike)}
                    className="rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-0.5 text-[11px] text-slate-400 hover:text-white"
                  >
                    {bike}
                  </button>
                ))}
              </div>

              <button
                type="button"
                disabled={
                  isSavingProfile || usernameCheck.status !== "available"
                }
                onClick={() => void handleSaveProfile()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 px-5 py-2 text-xs font-bold text-zinc-950 shadow-md transition hover:brightness-110 disabled:opacity-50"
              >
                <Check className="h-4 w-4" />
                <span>{isSavingProfile ? "Saving..." : "Save Profile & Avatar"}</span>
              </button>
            </div>
          </div>
        ) : null}
      </section>

      {/* Two-Level Ride DNA Section */}
      <section className="space-y-5 rounded-3xl border border-white/[0.08] bg-[#0f1118]/95 p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-emerald-400" />
              <h2 className="font-display text-xl font-bold text-white">
                Your Two-Level Ride DNA
              </h2>
              <span className="rounded-full bg-white/10 px-2.5 py-0.5 font-mono text-xs text-slate-200">
                {rider.preferences.length}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              Used to highlight matching ongoing &amp; upcoming trips across the hub.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {isEditingDna ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedOptionIds(
                      new Set(rider.preferences.map((p) => p.optionId))
                    );
                    setIsEditingDna(false);
                  }}
                  className="rounded-xl border border-white/12 px-3.5 py-2 text-xs font-medium text-slate-300 hover:bg-white/[0.06]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isSavingPrefs}
                  onClick={() => void handleSaveDna()}
                  className="rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-50"
                >
                  {isSavingPrefs ? "Saving..." : "Save Ride DNA"}
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setIsEditingDna(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.05] px-4 py-2 text-xs font-semibold text-white transition hover:border-emerald-400/50 hover:bg-white/[0.1]"
              >
                <Pencil className="h-3.5 w-3.5 text-emerald-400" />
                <span>Edit Preferences &amp; Add Tags</span>
              </button>
            )}
          </div>
        </div>

        {!isEditingDna ? (
          groupedPreferences.length === 0 ? (
            <div className="rounded-2xl border border-white/[0.06] bg-[#090b10] p-6 text-center text-sm text-slate-400">
              No ride preferences selected yet. Click{" "}
              <strong className="text-white">Edit Preferences</strong> to tune
              your Ride DNA.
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

                {/* Add Custom Level 2 Option */}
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
    </main>
  );
}
