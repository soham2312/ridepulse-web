"use client";

import { Calendar, CheckCircle2, Layers, Radio } from "lucide-react";
import type { TripFilterTab } from "@/types/ride";

export interface TripStatusTabsProps {
  activeTab: TripFilterTab;
  isLoading?: boolean;
  counts: {
    all: number;
    active: number;
    planned: number;
    completed: number;
  };
  onChange: (tab: TripFilterTab) => void;
}

export function TripStatusTabs({
  activeTab,
  isLoading = false,
  counts,
  onChange,
}: TripStatusTabsProps) {
  const tabs: Array<{
    id: TripFilterTab;
    label: string;
    count: number;
    liveDot?: boolean;
    Icon: typeof Layers;
  }> = [
    { id: "all", label: "All Trips", count: counts.all, Icon: Layers },
    {
      id: "active",
      label: "Ongoing",
      count: counts.active,
      liveDot: true,
      Icon: Radio,
    },
    { id: "planned", label: "Upcoming", count: counts.planned, Icon: Calendar },
    {
      id: "completed",
      label: "Completed",
      count: counts.completed,
      Icon: CheckCircle2,
    },
  ];

  return (
    <div
      role="tablist"
      aria-label="Filter trips by status"
      className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-white/[0.08] bg-[#0e1017] p-1.5 sm:flex-nowrap"
    >
      {tabs.map(({ id, label, count, liveDot, Icon }) => {
        const isActive = activeTab === id;
        return (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(id)}
            className={`flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2 text-xs font-semibold transition sm:flex-initial sm:px-3.5 sm:text-sm ${
              isActive
                ? "bg-gradient-to-r from-orange-500 to-amber-500 text-zinc-950 shadow-md shadow-orange-500/20"
                : "text-slate-300 hover:bg-white/[0.05] hover:text-white"
            }`}
          >
            {liveDot ? (
              <span className="relative flex h-2 w-2">
                <span
                  className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 ${
                    isActive ? "bg-zinc-900" : "bg-emerald-400"
                  }`}
                />
                <span
                  className={`relative inline-flex h-2 w-2 rounded-full ${
                    isActive ? "bg-zinc-950" : "bg-emerald-400"
                  }`}
                />
              </span>
            ) : (
              <Icon className="h-3.5 w-3.5 shrink-0" />
            )}

            <span>{label}</span>

            <span
              className={`rounded-full px-2 py-0.5 font-mono text-[11px] ${
                isActive
                  ? "bg-zinc-950/20 text-zinc-950"
                  : "bg-white/[0.07] text-slate-300"
              }`}
            >
              {isLoading ? "…" : count}
            </span>
          </button>
        );
      })}
    </div>
  );
}
