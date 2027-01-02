"use client";

import {
  Bike,
  Flame,
  Search,
  SlidersHorizontal,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { useState } from "react";
import type { PreferenceCategory } from "@/types/preference";

export interface PreferenceFilterBarProps {
  categories: PreferenceCategory[];
  searchQuery: string;
  selectedOptionCode: string;
  onlyMatchingRiderDna: boolean;
  onlyMyTrips: boolean;
  onlyFriendsTrips?: boolean;
  recommendedSort?: boolean;
  hasRiderDna: boolean;
  isLoggedIn: boolean;
  onSearchChange: (query: string) => void;
  onSelectOptionCode: (code: string) => void;
  onToggleMatchRiderDna: () => void;
  onToggleMyTrips: () => void;
  onToggleFriendsTrips?: () => void;
  onToggleRecommendedSort?: () => void;
  onResetFilters: () => void;
}

export function PreferenceFilterBar({
  categories,
  searchQuery,
  selectedOptionCode,
  onlyMatchingRiderDna,
  onlyMyTrips,
  onlyFriendsTrips = false,
  recommendedSort = false,
  hasRiderDna,
  isLoggedIn,
  onSearchChange,
  onSelectOptionCode,
  onToggleMatchRiderDna,
  onToggleMyTrips,
  onToggleFriendsTrips,
  onToggleRecommendedSort,
  onResetFilters,
}: PreferenceFilterBarProps) {
  const [selectedCategoryCode, setSelectedCategoryCode] = useState<string>("terrain");

  const activeCategory =
    categories.find((c) => c.code === selectedCategoryCode) ?? categories[0];

  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    Boolean(selectedOptionCode) ||
    onlyMatchingRiderDna ||
    onlyMyTrips ||
    onlyFriendsTrips ||
    recommendedSort;

  return (
    <div className="space-y-4 rounded-3xl border border-white/[0.08] bg-[#0f1118]/90 p-5">
      {/* Top Row: Search + My Trips + Match My DNA + Clear */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search by route, hill station, destination, or #tag..."
            className="w-full rounded-2xl border border-white/10 bg-[#090b10] py-2.5 pr-4 pl-10 text-sm text-white placeholder-slate-500 outline-none transition focus:border-orange-400/70"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isLoggedIn && onToggleFriendsTrips ? (
            <button
              type="button"
              aria-pressed={onlyFriendsTrips}
              onClick={onToggleFriendsTrips}
              className={`inline-flex items-center gap-1.5 rounded-2xl border px-3.5 py-2.5 text-xs font-semibold transition ${
                onlyFriendsTrips
                  ? "border-sky-400 bg-sky-500/20 text-sky-200 shadow-sm shadow-sky-500/15"
                  : "border-white/10 bg-white/[0.04] text-slate-300 hover:border-sky-400/40 hover:text-white"
              }`}
            >
              <Users className="h-3.5 w-3.5 text-sky-400" />
              <span>Friends&apos; Trips</span>
            </button>
          ) : null}

          {isLoggedIn && onToggleRecommendedSort ? (
            <button
              type="button"
              aria-pressed={recommendedSort}
              onClick={onToggleRecommendedSort}
              className={`inline-flex items-center gap-1.5 rounded-2xl border px-3.5 py-2.5 text-xs font-semibold transition ${
                recommendedSort
                  ? "border-amber-400 bg-amber-500/20 text-amber-200 shadow-sm shadow-amber-500/15"
                  : "border-white/10 bg-white/[0.04] text-slate-300 hover:border-amber-400/40 hover:text-white"
              }`}
            >
              <Flame className="h-3.5 w-3.5 text-amber-400" />
              <span>Recommended</span>
            </button>
          ) : null}

          {isLoggedIn ? (
            <button
              type="button"
              aria-pressed={onlyMyTrips}
              onClick={onToggleMyTrips}
              className={`inline-flex items-center gap-1.5 rounded-2xl border px-3.5 py-2.5 text-xs font-semibold transition ${
                onlyMyTrips
                  ? "border-orange-400 bg-orange-500/20 text-orange-200 shadow-sm shadow-orange-500/15"
                  : "border-white/10 bg-white/[0.04] text-slate-300 hover:border-orange-400/40 hover:text-white"
              }`}
            >
              <Bike className="h-3.5 w-3.5 text-orange-400" />
              <span>My Trips</span>
            </button>
          ) : null}

          {hasRiderDna ? (
            <button
              type="button"
              aria-pressed={onlyMatchingRiderDna}
              onClick={onToggleMatchRiderDna}
              className={`inline-flex items-center gap-1.5 rounded-2xl border px-3.5 py-2.5 text-xs font-semibold transition ${
                onlyMatchingRiderDna
                  ? "border-emerald-400 bg-emerald-500/20 text-emerald-200 shadow-sm shadow-emerald-500/15"
                  : "border-white/10 bg-white/[0.04] text-slate-300 hover:border-emerald-400/40 hover:text-white"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
              <span>Matched to My Style</span>
            </button>
          ) : null}

          {hasActiveFilters ? (
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex items-center gap-1 rounded-2xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-xs font-medium text-slate-300 transition hover:bg-white/[0.09] hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
          ) : null}
        </div>
      </div>

      {/* Level 1 Category Selector */}
      {categories.length > 0 ? (
        <div className="space-y-3 border-t border-white/[0.06] pt-3.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <SlidersHorizontal className="h-3 w-3" />
              Category:
            </span>
            {categories.map((cat) => {
              const isSelectedCat = activeCategory?.code === cat.code;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategoryCode(cat.code)}
                  className={`rounded-xl px-3 py-1 text-xs font-semibold transition ${
                    isSelectedCat
                      ? "bg-white/12 text-white"
                      : "text-slate-400 hover:bg-white/[0.05] hover:text-slate-200"
                  }`}
                >
                  {cat.name}
                </button>
              );
            })}
          </div>

          {/* Level 2 Sub-Option Chips */}
          {activeCategory ? (
            <div className="flex flex-wrap items-center gap-2">
              {activeCategory.options.map((opt) => {
                const isSelected = selectedOptionCode === opt.code;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() =>
                      onSelectOptionCode(isSelected ? "" : opt.code)
                    }
                    title={opt.description ?? opt.name}
                    className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                      isSelected
                        ? "border-orange-400 bg-orange-500/20 text-orange-200"
                        : "border-white/10 bg-[#141722] text-slate-300 hover:border-white/25 hover:text-white"
                    }`}
                  >
                    {opt.name}
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
