"use client";

import { Camera, Link2, RotateCcw, Upload } from "lucide-react";
import { useRef, useState, type ChangeEvent } from "react";
import {
  RIDER_AVATAR_PRESETS,
  resizeImageFileToDataUrl,
} from "@/config/avatars";

export interface AvatarPickerProps {
  value: string | null;
  fallbackInitials: string;
  googleAvatarUrl?: string | null;
  onChange: (nextAvatarUrl: string | null) => void;
}

export function AvatarPicker({
  value,
  fallbackInitials,
  googleAvatarUrl,
  onChange,
}: AvatarPickerProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [showUrlBox, setShowUrlBox] = useState<boolean>(false);
  const [customUrlInput, setCustomUrlInput] = useState<string>("");
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);

  const handleFileSelected = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setUploadError(null);
    setIsProcessing(true);
    try {
      const resizedDataUrl = await resizeImageFileToDataUrl(file);
      onChange(resizedDataUrl);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : "Could not process selected photo."
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const applyCustomUrl = () => {
    const trimmed = customUrlInput.trim();
    if (!trimmed) return;
    if (!trimmed.startsWith("https://") && !trimmed.startsWith("http://")) {
      setUploadError("Image URL must start with https://");
      return;
    }
    setUploadError(null);
    onChange(trimmed);
    setCustomUrlInput("");
    setShowUrlBox(false);
  };

  return (
    <div className="flex flex-col gap-5 rounded-2xl border border-white/[0.08] bg-[#0a0c12] p-5 lg:flex-row lg:items-center lg:justify-between">
      {/* Left: Avatar Preview + Upload Actions */}
      <div className="flex items-center gap-4">
        <div className="relative h-16 w-16 shrink-0">
          {value ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={value}
              alt="Rider avatar preview"
              className="h-16 w-16 rounded-full border-2 border-orange-400/70 object-cover shadow-lg shadow-orange-500/15"
            />
          ) : (
            <div className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-orange-400/50 bg-orange-500/15 font-display text-lg font-bold text-orange-300">
              {fallbackInitials}
            </div>
          )}

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="absolute -right-1 -bottom-1 flex h-7 w-7 items-center justify-center rounded-full border border-zinc-950 bg-orange-500 text-zinc-950 shadow-md transition hover:bg-orange-400"
            title="Upload custom photo"
          >
            <Camera className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="space-y-2">
          <div>
            <h3 className="text-sm font-semibold text-white">Rider Avatar</h3>
            <p className="text-xs text-slate-400">
              Upload a photo, paste a link, or pick a rider badge.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(e) => void handleFileSelected(e)}
              className="hidden"
            />

            <button
              type="button"
              disabled={isProcessing}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.06] px-3 py-1.5 text-xs font-semibold text-white transition hover:border-orange-400/50 hover:bg-white/[0.1] disabled:opacity-50"
            >
              <Upload className="h-3.5 w-3.5 text-orange-400" />
              <span>{isProcessing ? "Processing..." : "Upload Photo"}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowUrlBox((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-white/20 hover:text-white"
            >
              <Link2 className="h-3.5 w-3.5" />
              <span>Image URL</span>
            </button>

            {googleAvatarUrl && value !== googleAvatarUrl ? (
              <button
                type="button"
                onClick={() => {
                  setUploadError(null);
                  onChange(googleAvatarUrl);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-300 transition hover:bg-emerald-500/20"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Use Google Photo</span>
              </button>
            ) : null}
          </div>

          {showUrlBox ? (
            <div className="flex gap-2 pt-1">
              <input
                type="url"
                value={customUrlInput}
                onChange={(e) => setCustomUrlInput(e.target.value)}
                placeholder="https://example.com/my-helmet-avatar.jpg"
                className="w-56 rounded-xl border border-white/12 bg-[#12151f] px-3 py-1.5 text-xs text-white outline-none focus:border-orange-400 sm:w-64"
              />
              <button
                type="button"
                onClick={applyCustomUrl}
                className="rounded-xl bg-orange-500 px-3 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-orange-400"
              >
                Apply
              </button>
            </div>
          ) : null}

          {uploadError ? (
            <p className="text-xs text-rose-300">{uploadError}</p>
          ) : null}
        </div>
      </div>

      {/* Right: Compact Circular Emblem Strip */}
      <div className="border-t border-white/[0.06] pt-4 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-5">
        <div className="mb-2 text-[11px] font-medium uppercase tracking-wider text-slate-500">
          Rider Badges
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {RIDER_AVATAR_PRESETS.map((preset) => {
            const isSelected = value === preset.dataUri;
            return (
              <button
                key={preset.id}
                type="button"
                title={preset.label}
                aria-label={preset.label}
                onClick={() => {
                  setUploadError(null);
                  onChange(preset.dataUri);
                }}
                className={`group relative rounded-full p-0.5 transition ${
                  isSelected
                    ? "ring-2 ring-orange-400 ring-offset-2 ring-offset-[#0a0c12]"
                    : "opacity-75 hover:scale-105 hover:opacity-100"
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={preset.dataUri}
                  alt={preset.label}
                  className="h-10 w-10 rounded-full"
                />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
