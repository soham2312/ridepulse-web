"use client";

import {
  ArrowRight,
  AtSign,
  Bike,
  CheckCircle2,
  Loader2,
  Sparkles,
  XCircle,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { useGetPreferencesCatalogQuery } from "@/api/preferences.api";
import { AvatarPicker } from "@/components/profile/AvatarPicker";
import { POPULAR_MOTORCYCLES } from "@/config/avatars";
import { useAuthSession } from "@/hooks/useAuthSession";
import { useDebouncedUsernameCheck } from "@/hooks/useDebouncedUsernameCheck";

export default function OnboardingPage() {
  const router = useRouter();
  const {
    rider,
    onboardingDraft,
    isHydrated,
    isCompletingSignup,
    submitOnboarding,
  } = useAuthSession();
  const { data: catalogData, isLoading: isLoadingCatalog } =
    useGetPreferencesCatalogQuery();

  const [initializedFromDraft, setInitializedFromDraft] =
    useState<boolean>(false);
  const [username, setUsername] = useState<string>("");
  const [displayName, setDisplayName] = useState<string>("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [bikeModel, setBikeModel] = useState<string>("");
  const [selectedOptionIds, setSelectedOptionIds] = useState<Set<string>>(
    () => new Set()
  );

  // Prefill once from Google verification draft
  if (onboardingDraft && !initializedFromDraft) {
    setInitializedFromDraft(true);
    setUsername(onboardingDraft.prefill.suggestedUsername || "");
    setDisplayName(onboardingDraft.prefill.displayName || "");
    setAvatarUrl(onboardingDraft.prefill.avatarUrl || null);
  }

  useEffect(() => {
    if (!isHydrated) return;
    if (rider) {
      router.replace("/");
      return;
    }
    if (!onboardingDraft) {
      router.replace("/signup");
    }
  }, [isHydrated, rider, onboardingDraft, router]);

  const usernameCheck = useDebouncedUsernameCheck(username);

  const toggleOption = (optionId: string) => {
    setSelectedOptionIds((prev) => {
      const next = new Set(prev);
      if (next.has(optionId)) next.delete(optionId);
      else next.add(optionId);
      return next;
    });
  };

  const canSubmit =
    !isCompletingSignup &&
    usernameCheck.status === "available" &&
    selectedOptionIds.size >= 1;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;

    await submitOnboarding({
      username: username.trim(),
      displayName: displayName.trim(),
      avatarUrl,
      bikeModel: bikeModel.trim(),
      optionIds: Array.from(selectedOptionIds),
    });
  };

  const initials = (displayName || username || "RP").slice(0, 2).toUpperCase();

  if (!isHydrated || !onboardingDraft) {
    return (
      <main className="mx-auto flex max-w-4xl items-center justify-center px-4 py-24">
        <Loader2 className="h-7 w-7 animate-spin text-orange-400" />
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-8">
        {/* Header */}
        <div className="rounded-3xl border border-white/[0.09] bg-gradient-to-br from-[#131724] via-[#0e111a] to-[#090b10] p-7 sm:p-9">
          <span className="inline-flex items-center gap-2 rounded-full border border-orange-500/30 bg-orange-500/10 px-3.5 py-1 text-xs font-semibold text-orange-300">
            <Sparkles className="h-3.5 w-3.5" />
            Final Step • Create Your Rider Profile
          </span>
          <h1 className="mt-3 font-display text-2xl font-bold text-white sm:text-3xl">
            Set up your RidePulse identity &amp; Ride DNA
          </h1>
          <p className="mt-1.5 text-sm text-slate-400">
            Your account is created once you submit below, taking you straight to
            all ongoing, upcoming, and completed trips.
          </p>
        </div>

        {/* Step 1: Avatar, Handle & Bike */}
        <section className="space-y-6 rounded-3xl border border-white/[0.08] bg-[#0f1118]/95 p-6 sm:p-8">
          <div>
            <h2 className="font-display text-lg font-bold text-white">
              1. Avatar, Handle &amp; Motorcycle
            </h2>
            <p className="text-xs text-slate-400">
              Customize how fellow riders recognize you on pack rides.
            </p>
          </div>

          <AvatarPicker
            value={avatarUrl}
            fallbackInitials={initials}
            googleAvatarUrl={onboardingDraft.prefill.avatarUrl}
            onChange={setAvatarUrl}
          />

          <div className="grid gap-5 sm:grid-cols-2">
            {/* Username with Live Availability */}
            <div className="space-y-1.5">
              <label
                htmlFor="onboarding-username"
                className="block text-xs font-semibold text-slate-300"
              >
                Rider Handle <span className="text-orange-400">*</span>
              </label>
              <div className="relative">
                <AtSign className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  id="onboarding-username"
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="soham_rides"
                  className="w-full rounded-2xl border border-white/12 bg-[#090b10] py-2.5 pr-9 pl-9 font-mono text-sm text-white outline-none transition focus:border-orange-400"
                />
                <div className="absolute top-1/2 right-3 -translate-y-1/2">
                  {usernameCheck.status === "checking" ? (
                    <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
                  ) : usernameCheck.status === "available" ? (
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

            {/* Display Name */}
            <div className="space-y-1.5">
              <label
                htmlFor="onboarding-display-name"
                className="block text-xs font-semibold text-slate-300"
              >
                Display Name
              </label>
              <input
                id="onboarding-display-name"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Soham"
                className="w-full rounded-2xl border border-white/12 bg-[#090b10] px-3.5 py-2.5 text-sm text-white outline-none transition focus:border-orange-400"
              />
            </div>
          </div>

          {/* Bike Model + Quick Chips */}
          <div className="space-y-2.5">
            <label
              htmlFor="onboarding-bike"
              className="block text-xs font-semibold text-slate-300"
            >
              Your Motorcycle
            </label>
            <div className="relative">
              <Bike className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                id="onboarding-bike"
                type="text"
                value={bikeModel}
                onChange={(e) => setBikeModel(e.target.value)}
                placeholder="e.g. Royal Enfield Himalayan 450"
                className="w-full rounded-2xl border border-white/12 bg-[#090b10] py-2.5 pr-4 pl-10 text-sm text-white outline-none transition focus:border-orange-400"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-slate-500">Quick pick:</span>
              {POPULAR_MOTORCYCLES.map((bike) => (
                <button
                  key={bike}
                  type="button"
                  onClick={() => setBikeModel(bike)}
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] transition ${
                    bikeModel === bike
                      ? "border-orange-400 bg-orange-500/20 text-orange-200"
                      : "border-white/10 bg-white/[0.03] text-slate-400 hover:border-white/20 hover:text-slate-200"
                  }`}
                >
                  {bike}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Step 2: Two-Level Preferences */}
        <section className="space-y-5 rounded-3xl border border-white/[0.08] bg-[#0f1118]/95 p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold text-white">
                2. Select Your Two-Level Ride Preferences{" "}
                <span className="text-orange-400">*</span>
              </h2>
              <p className="text-xs text-slate-400">
                Choose at least 1 preference across terrain, distance, duration, or
                pace.
              </p>
            </div>
            <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 font-mono text-xs font-semibold text-emerald-300">
              {selectedOptionIds.size} selected
            </span>
          </div>

          {isLoadingCatalog ? (
            <div className="grid gap-4 md:grid-cols-2">
              {[0, 1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className="h-28 animate-pulse rounded-2xl bg-white/[0.04]"
                />
              ))}
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {(catalogData?.categories ?? []).map((cat) => (
                <div
                  key={cat.id}
                  className="rounded-2xl border border-white/[0.07] bg-[#090b10] p-4"
                >
                  <h3 className="text-sm font-semibold text-white">
                    {cat.name}
                  </h3>
                  {cat.description ? (
                    <p className="mt-0.5 text-xs text-slate-500">
                      {cat.description}
                    </p>
                  ) : null}

                  <div className="mt-3 flex flex-wrap gap-2">
                    {cat.options.map((opt) => {
                      const active = selectedOptionIds.has(opt.id);
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => toggleOption(opt.id)}
                          className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                            active
                              ? "border-emerald-400 bg-emerald-500/20 text-emerald-200"
                              : "border-white/10 bg-[#131722] text-slate-300 hover:border-white/25 hover:text-white"
                          }`}
                        >
                          {opt.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Submit Bar */}
        <div className="flex flex-col items-center justify-between gap-4 rounded-3xl border border-white/[0.09] bg-[#0f1118] p-5 sm:flex-row sm:px-7">
          <div className="text-xs text-slate-400">
            {selectedOptionIds.size === 0
              ? "Select at least 1 ride preference to activate your account."
              : usernameCheck.status !== "available"
                ? "Pick an available @handle above to continue."
                : "Ready! Clicking below creates your account and opens the Trips Home feed."}
          </div>

          <button
            type="submit"
            disabled={!canSubmit}
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-orange-500 to-amber-500 px-6 py-3 text-sm font-bold text-zinc-950 shadow-lg shadow-orange-500/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45 sm:w-auto"
          >
            {isCompletingSignup ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Creating Rider Profile...</span>
              </>
            ) : (
              <>
                <span>Create Profile &amp; Open Trips</span>
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </div>
      </form>
    </main>
  );
}
