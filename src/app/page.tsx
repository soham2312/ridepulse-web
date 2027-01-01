"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  api,
  API_URL,
  GOOGLE_CLIENT_ID,
  type HealthResponse,
  type PreferenceCategory,
  type RiderProfile,
  type RideSummary,
} from "@/lib/api";

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (cfg: {
            client_id: string;
            callback: (res: { credential: string }) => void;
          }) => void;
          renderButton: (el: HTMLElement, opts: Record<string, unknown>) => void;
        };
      };
    };
  }
}

const TOKEN_KEY = "ridepulse_jwt";

export default function HomePage() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [healthError, setHealthError] = useState<string | null>(null);
  const [categories, setCategories] = useState<PreferenceCategory[]>([]);
  const [rides, setRides] = useState<RideSummary[]>([]);
  const [activeFilter, setActiveFilter] = useState<string>("");

  const [token, setToken] = useState<string | null>(null);
  const [rider, setRider] = useState<RiderProfile | null>(null);
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [bikeModel, setBikeModel] = useState("");
  const [selectedOptionIds, setSelectedOptionIds] = useState<Set<string>>(new Set());
  const [newOptionByCat, setNewOptionByCat] = useState<Record<string, string>>({});

  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const googleBtnRef = useRef<HTMLDivElement | null>(null);

  const loadHealth = useCallback(async () => {
    setHealthError(null);
    try {
      setHealth(await api.health());
    } catch (err) {
      setHealth(null);
      setHealthError(err instanceof Error ? err.message : "Backend unreachable");
    }
  }, []);

  const loadCatalogAndRides = useCallback(async (optionCode?: string) => {
    try {
      const [catalog, rideList] = await Promise.all([
        api.getPreferencesCatalog(),
        api.listRides("completed", optionCode || undefined),
      ]);
      setCategories(catalog.categories);
      setRides(rideList);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Failed to load catalog");
    }
  }, []);

  const loadProfile = useCallback(async (jwt: string) => {
    try {
      const profile = await api.getMe(jwt);
      setRider(profile);
      setUsername(profile.username);
      setDisplayName(profile.displayName || "");
      setBikeModel(profile.bikeModel || "");
      setSelectedOptionIds(new Set(profile.preferences.map((p) => p.optionId)));
    } catch {
      localStorage.removeItem(TOKEN_KEY);
      setToken(null);
      setRider(null);
    }
  }, []);

  useEffect(() => {
    loadHealth();
    loadCatalogAndRides();
    const saved = localStorage.getItem(TOKEN_KEY);
    if (saved) {
      setToken(saved);
      loadProfile(saved);
    }
  }, [loadHealth, loadCatalogAndRides, loadProfile]);

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID || token || !googleBtnRef.current) return;
    const init = () => {
      if (!window.google || !googleBtnRef.current) return;
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: async ({ credential }) => {
          setErrorMessage(null);
          try {
            const auth = await api.loginWithGoogle(credential);
            localStorage.setItem(TOKEN_KEY, auth.token);
            setToken(auth.token);
            await loadProfile(auth.token);
            setStatusMessage(auth.isNewRider ? "Welcome to RidePulse! Pick your preferences below." : "Signed in with Google.");
          } catch (err) {
            setErrorMessage(err instanceof Error ? err.message : "Google login failed");
          }
        },
      });
      window.google.accounts.id.renderButton(googleBtnRef.current, {
        theme: "filled_black",
        size: "large",
        shape: "pill",
        text: "signin_with",
      });
    };
    const timer = setInterval(() => {
      if (window.google) {
        init();
        clearInterval(timer);
      }
    }, 200);
    return () => clearInterval(timer);
  }, [token, loadProfile]);

  const toggleOption = (optionId: string) => {
    setSelectedOptionIds((prev) => {
      const next = new Set(prev);
      if (next.has(optionId)) next.delete(optionId);
      else next.add(optionId);
      return next;
    });
  };

  const handleSaveProfileAndPrefs = async () => {
    if (!token) return;
    setSaving(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      await api.updateMe(token, { username, displayName, bikeModel });
      await api.updateMyPreferences(token, Array.from(selectedOptionIds));
      await loadProfile(token);
      setStatusMessage("Profile & preferences saved.");
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Could not save changes");
    } finally {
      setSaving(false);
    }
  };

  const handleAddCustomOption = async (categoryCode: string) => {
    if (!token) return;
    const name = (newOptionByCat[categoryCode] || "").trim();
    if (!name) return;
    setErrorMessage(null);
    try {
      const opt = await api.addPreferenceOption(token, categoryCode, name);
      setNewOptionByCat((prev) => ({ ...prev, [categoryCode]: "" }));
      setSelectedOptionIds((prev) => new Set(prev).add(opt.id));
      await loadCatalogAndRides(activeFilter);
      setStatusMessage(`Added "${opt.name}" under ${categoryCode}.`);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Could not add custom option");
    }
  };

  const handleFilterChange = async (optionCode: string) => {
    const next = activeFilter === optionCode ? "" : optionCode;
    setActiveFilter(next);
    await loadCatalogAndRides(next);
  };

  const handleSignOut = () => {
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setRider(null);
    setSelectedOptionIds(new Set());
    setStatusMessage("Signed out.");
  };

  return (
    <main className="mx-auto max-w-5xl space-y-8 px-6 py-12">
      {/* Header + Backend Status */}
      <header className="flex flex-col gap-4 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="inline-block rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-400">
            RidePulse • Cut 1
          </span>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-white">
            Find your pack. Ride your roads.
          </h1>
          <p className="mt-1 text-xs text-zinc-400">
            API: <code className="text-zinc-200">{API_URL}</code>
          </p>
        </div>

        <div className="flex items-center gap-3 rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-xs">
          <div>
            <div className="text-zinc-500">Backend</div>
            <div className={healthError ? "font-medium text-rose-400" : "font-medium text-emerald-400"}>
              {healthError ? "unreachable" : health?.status || "checking..."}
            </div>
          </div>
          <div className="h-6 w-px bg-zinc-800" />
          <div>
            <div className="text-zinc-500">Supabase DB</div>
            <div
              className={
                health?.database === "connected"
                  ? "font-medium text-emerald-400"
                  : "font-medium text-amber-400"
              }
            >
              {health?.database || (healthError ? "offline" : "...")}
            </div>
          </div>
          <button
            onClick={loadHealth}
            className="ml-1 rounded-lg bg-zinc-800 px-2.5 py-1 text-zinc-200 hover:bg-zinc-700"
          >
            Refresh
          </button>
        </div>
      </header>

      {statusMessage && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
          {statusMessage}
        </div>
      )}
      {errorMessage && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
          {errorMessage}
        </div>
      )}

      {/* Auth / Rider Profile */}
      <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-white">
            {rider ? `Rider Profile — @${rider.username}` : "Rider Login (Google Only)"}
          </h2>
          {rider && (
            <button
              onClick={handleSignOut}
              className="rounded-lg bg-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-700"
            >
              Sign out
            </button>
          )}
        </div>

        {!rider ? (
          <div className="mt-4">
            {GOOGLE_CLIENT_ID ? (
              <div ref={googleBtnRef} />
            ) : (
              <p className="text-sm text-amber-300">
                Set <code>NEXT_PUBLIC_GOOGLE_CLIENT_ID</code> in Vercel (and <code>GOOGLE_CLIENT_ID</code> on Render) to enable Google Sign-In.
              </p>
            )}
          </div>
        ) : (
          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            <label className="block text-xs text-zinc-400">
              Username
              <input
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white"
              />
            </label>
            <label className="block text-xs text-zinc-400">
              Display Name
              <input
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white"
              />
            </label>
            <label className="block text-xs text-zinc-400">
              Bike Model
              <input
                value={bikeModel}
                onChange={(e) => setBikeModel(e.target.value)}
                placeholder="e.g. Himalayan 450"
                className="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white"
              />
            </label>
          </div>
        )}
      </section>

      {/* Two-Level Preferences */}
      <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-white">Two-Level Ride Preferences</h2>
            <p className="text-xs text-zinc-400">
              Click chips to filter sample rides below{rider ? " — or select your preferences and save." : "."}
            </p>
          </div>
          {rider && (
            <button
              onClick={handleSaveProfileAndPrefs}
              disabled={saving}
              className="rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-emerald-400 disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Profile & Preferences"}
            </button>
          )}
        </div>

        <div className="mt-5 space-y-5">
          {categories.map((cat) => (
            <div key={cat.id} className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-4">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="text-sm font-semibold text-zinc-100">{cat.name}</h3>
                {cat.description && <span className="text-xs text-zinc-500">{cat.description}</span>}
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                {cat.options.map((opt) => {
                  const isSelected = selectedOptionIds.has(opt.id);
                  const isFiltered = activeFilter === opt.code;
                  return (
                    <button
                      key={opt.id}
                      onClick={() => (rider ? toggleOption(opt.id) : handleFilterChange(opt.code))}
                      className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                        isSelected || isFiltered
                          ? "border-emerald-400 bg-emerald-500/20 text-emerald-300"
                          : "border-zinc-700 bg-zinc-900 text-zinc-300 hover:border-zinc-500"
                      }`}
                      title={opt.description || opt.name}
                    >
                      {opt.name}
                      {opt.source === "user" ? " *" : ""}
                    </button>
                  );
                })}
              </div>

              {rider && (
                <div className="mt-3 flex gap-2">
                  <input
                    value={newOptionByCat[cat.code] || ""}
                    onChange={(e) =>
                      setNewOptionByCat((prev) => ({ ...prev, [cat.code]: e.target.value }))
                    }
                    placeholder={`Add custom option under ${cat.name}...`}
                    className="flex-1 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs text-white"
                  />
                  <button
                    onClick={() => handleAddCustomOption(cat.code)}
                    className="rounded-lg bg-zinc-800 px-3 py-1.5 text-xs text-zinc-200 hover:bg-zinc-700"
                  >
                    + Add
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Seeded Completed Rides */}
      <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-white">Completed Rides Archive</h2>
            <p className="text-xs text-zinc-400">
              Seeded routes inspired by Tales on 2 Wheels{activeFilter ? ` • Filtered by "${activeFilter}"` : ""}
            </p>
          </div>
          {activeFilter && (
            <button
              onClick={() => handleFilterChange("")}
              className="rounded-lg bg-zinc-800 px-3 py-1 text-xs text-zinc-200 hover:bg-zinc-700"
            >
              Clear filter
            </button>
          )}
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {rides.map((ride) => (
            <article
              key={ride.id}
              className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-4"
            >
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-sm font-semibold text-white">{ride.title}</h3>
                {ride.distanceKm && (
                  <span className="shrink-0 rounded-md bg-zinc-800 px-2 py-0.5 text-xs text-zinc-300">
                    {ride.distanceKm} km
                  </span>
                )}
              </div>
              {ride.routeSummary && (
                <p className="mt-1 text-xs text-emerald-400">{ride.routeSummary}</p>
              )}
              {ride.description && (
                <p className="mt-1.5 text-xs text-zinc-400">{ride.description}</p>
              )}
              <div className="mt-3 flex flex-wrap gap-1.5">
                {ride.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full border border-zinc-800 bg-zinc-900 px-2 py-0.5 text-[11px] text-zinc-400"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
