"use client";

import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";

export interface AlertBannerProps {
  kind: "success" | "error" | "info";
  message: string;
  onDismiss?: () => void;
}

const STYLES = {
  success: {
    box: "border-emerald-500/35 bg-emerald-500/10 text-emerald-100",
    iconColor: "text-emerald-400",
    Icon: CheckCircle2,
  },
  error: {
    box: "border-rose-500/35 bg-rose-500/10 text-rose-100",
    iconColor: "text-rose-400",
    Icon: AlertCircle,
  },
  info: {
    box: "border-orange-500/35 bg-orange-500/10 text-orange-100",
    iconColor: "text-orange-400",
    Icon: Info,
  },
} as const;

export function AlertBanner({ kind, message, onDismiss }: AlertBannerProps) {
  const { box, iconColor, Icon } = STYLES[kind];

  return (
    <div
      role="status"
      className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm shadow-lg backdrop-blur-md ${box}`}
    >
      <div className="flex items-center gap-2.5">
        <Icon className={`h-4 w-4 shrink-0 ${iconColor}`} />
        <span className="leading-snug">{message}</span>
      </div>

      {onDismiss ? (
        <button
          type="button"
          onClick={onDismiss}
          className="rounded-lg p-1 opacity-75 transition hover:bg-white/10 hover:opacity-100"
          aria-label="Dismiss message"
        >
          <X className="h-4 w-4" />
        </button>
      ) : null}
    </div>
  );
}
