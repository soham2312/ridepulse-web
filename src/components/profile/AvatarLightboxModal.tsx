"use client";

import { X } from "lucide-react";
import { useEffect } from "react";
import { ModalPortal } from "@/components/ui/ModalPortal";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";

export interface AvatarLightboxModalProps {
  isOpen: boolean;
  avatarUrl: string | null;
  displayName: string;
  username: string;
  onClose: () => void;
}

export function AvatarLightboxModal({
  isOpen,
  avatarUrl,
  displayName,
  username,
  onClose,
}: AvatarLightboxModalProps) {
  useBodyScrollLock(isOpen);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const initials = (displayName || username || "RP").slice(0, 2).toUpperCase();

  return (
    <ModalPortal>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${displayName || username} avatar preview`}
        onClick={onClose}
        className="fixed inset-0 z-[80] flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
      >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative flex flex-col items-center gap-4 rounded-3xl border border-white/15 bg-[#0f1118] p-8 shadow-2xl"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close avatar preview"
          className="absolute top-4 right-4 rounded-xl border border-white/12 bg-white/[0.05] p-2 text-slate-300 transition hover:bg-white/[0.12] hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        {avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={avatarUrl}
            alt={displayName || username}
            className="h-60 w-60 rounded-full border-2 border-orange-400/70 object-cover shadow-2xl sm:h-72 sm:w-72"
          />
        ) : (
          <div className="flex h-60 w-60 items-center justify-center rounded-full border-2 border-orange-400/50 bg-orange-500/15 font-display text-6xl font-bold text-orange-300 sm:h-72 sm:w-72">
            {initials}
          </div>
        )}

        <div className="text-center">
          <div className="font-display text-lg font-bold text-white">
            {displayName || `@${username}`}
          </div>
          <div className="font-mono text-xs text-emerald-300">@{username}</div>
        </div>
      </div>
      </div>
    </ModalPortal>
  );
}
