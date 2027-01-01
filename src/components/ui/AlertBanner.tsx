"use client";

export interface AlertBannerProps {
  kind: "success" | "error";
  message: string;
  onDismiss?: () => void;
}

export function AlertBanner({ kind, message, onDismiss }: AlertBannerProps) {
  const isSuccess = kind === "success";

  return (
    <div
      role="status"
      className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm ${
        isSuccess
          ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-200"
          : "border-rose-500/30 bg-rose-500/10 text-rose-200"
      }`}
    >
      <span>{message}</span>
      {onDismiss ? (
        <button
          type="button"
          onClick={onDismiss}
          className="rounded-lg px-2 py-0.5 text-xs font-medium opacity-75 transition hover:opacity-100"
          aria-label="Dismiss notification"
        >
          Dismiss
        </button>
      ) : null}
    </div>
  );
}
