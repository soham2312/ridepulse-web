"use client";

import { useState } from "react";
import type { PreferenceCategory } from "@/types/preference";

export interface PreferenceCatalogSectionProps {
  categories: PreferenceCategory[];
  isLoading: boolean;
  isSignedIn: boolean;
  isSaving: boolean;
  selectedOptionIds: ReadonlySet<string>;
  activeFilterCode: string;
  onToggleRiderOption: (optionId: string) => void;
  onToggleRideFilter: (optionCode: string) => void;
  onSavePreferences: () => void;
  onAddCustomOption: (categoryCode: string, optionName: string) => Promise<boolean>;
}

export function PreferenceCatalogSection({
  categories,
  isLoading,
  isSignedIn,
  isSaving,
  selectedOptionIds,
  activeFilterCode,
  onToggleRiderOption,
  onToggleRideFilter,
  onSavePreferences,
  onAddCustomOption,
}: PreferenceCatalogSectionProps) {
  const [customDraftByCategory, setCustomDraftByCategory] = useState<
    Record<string, string>
  >({});
  const [submittingCategory, setSubmittingCategory] = useState<string | null>(null);

  const handleAddOption = async (categoryCode: string) => {
    const draft = (customDraftByCategory[categoryCode] ?? "").trim();
    if (!draft) return;

    setSubmittingCategory(categoryCode);
    const created = await onAddCustomOption(categoryCode, draft);
    setSubmittingCategory(null);

    if (created) {
      setCustomDraftByCategory((prev) => ({ ...prev, [categoryCode]: "" }));
    }
  };

  return (
    <section className="rounded-3xl border border-zinc-800/90 bg-zinc-900/60 p-6 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <h2 className="text-lg font-semibold text-white">
              Two-Level Ride Preferences
            </h2>
            {isSignedIn ? (
              <span className="rounded-full bg-zinc-800 px-2.5 py-0.5 text-xs font-medium text-zinc-300">
                {selectedOptionIds.size} selected
              </span>
            ) : null}
          </div>

          <p className="text-xs text-zinc-400">
            {isSignedIn
              ? "Pick sub-options across categories to build your rider DNA, or add your own custom tag."
              : "Browse our two-level preference catalog — click any chip to filter completed rides below."}
          </p>
        </div>

        {isSignedIn ? (
          <button
            type="button"
            onClick={onSavePreferences}
            disabled={isSaving}
            className="rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-50"
          >
            {isSaving ? "Saving..." : "Save Profile & Preferences"}
          </button>
        ) : null}
      </div>

      {isLoading ? (
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="h-32 animate-pulse rounded-2xl border border-zinc-800 bg-zinc-950/60"
            />
          ))}
        </div>
      ) : categories.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-950/60 p-6 text-center text-sm text-zinc-400">
          No preference categories available yet. Verify that Liquibase migrations ran on
          the backend.
        </div>
      ) : (
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {categories.map((category) => {
            const selectedInCat = category.options.filter((opt) =>
              selectedOptionIds.has(opt.id)
            ).length;

            return (
              <div
                key={category.id}
                className="flex flex-col justify-between rounded-2xl border border-zinc-800/90 bg-zinc-950/75 p-4 transition hover:border-zinc-700/80"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-zinc-100">
                        {category.name}
                      </h3>
                      {category.description ? (
                        <p className="mt-0.5 text-xs text-zinc-500">
                          {category.description}
                        </p>
                      ) : null}
                    </div>

                    {isSignedIn && selectedInCat > 0 ? (
                      <span className="shrink-0 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-300">
                        {selectedInCat}
                      </span>
                    ) : null}
                  </div>

                  <div className="mt-3.5 flex flex-wrap gap-2">
                    {category.options.map((option) => {
                      const isActive = isSignedIn
                        ? selectedOptionIds.has(option.id)
                        : activeFilterCode === option.code;

                      return (
                        <button
                          key={option.id}
                          type="button"
                          onClick={() =>
                            isSignedIn
                              ? onToggleRiderOption(option.id)
                              : onToggleRideFilter(option.code)
                          }
                          title={option.description ?? option.name}
                          className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                            isActive
                              ? "border-emerald-400/80 bg-emerald-500/20 text-emerald-200 shadow-sm shadow-emerald-500/10"
                              : "border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-600 hover:text-white"
                          }`}
                        >
                          {option.name}
                          {option.source === "user" ? (
                            <span className="ml-1 text-[10px] text-emerald-400">
                              • custom
                            </span>
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {isSignedIn ? (
                  <div className="mt-4 flex gap-2 border-t border-zinc-800/70 pt-3">
                    <input
                      type="text"
                      value={customDraftByCategory[category.code] ?? ""}
                      onChange={(e) =>
                        setCustomDraftByCategory((prev) => ({
                          ...prev,
                          [category.code]: e.target.value,
                        }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleAddOption(category.code);
                        }
                      }}
                      placeholder={`Add custom ${category.name.toLowerCase()}...`}
                      className="flex-1 rounded-xl border border-zinc-800 bg-zinc-900/90 px-3 py-1.5 text-xs text-white outline-none transition focus:border-emerald-500/60"
                    />
                    <button
                      type="button"
                      disabled={submittingCategory === category.code}
                      onClick={() => handleAddOption(category.code)}
                      className="rounded-xl border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-zinc-700 disabled:opacity-50"
                    >
                      {submittingCategory === category.code ? "..." : "+ Add"}
                    </button>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
