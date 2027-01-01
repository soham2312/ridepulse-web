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
    <div className="rounded-2xl border border-white/[0.08] bg-[#0b0d13] p-5">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
        {/* Live Avatar Preview */}
        <div className="relative h-20 w-20 shrink-0">
          {value ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={value}
              alt="Rider avatar preview"
              className="h-20 w-20 rounded-full border-2 border-orange-400/60 object-cover shadow-lg shadow-orange-500/15"
            />
          ) : (
            <div className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-orange-400/50 bg-orange-500/15 font-display text-xl font-bold text-orange-300">
              {fallbackInitials}
            </div>
          )}

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="absolute -right-1 -bottom-1 flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-orange-500 text-zinc-950 shadow-md transition hover:bg-orange-400"
            title="Upload custom photo"
          >
            <Camera className="h-4 w-4" />
          </button>
        </div>

        {/* Action Buttons */}
        <div className="flex-1 space-y-2.5">
          <div>
            <h3 className="text-sm font-semibold text-white">Rider Avatar</h3>
            <p className="text-xs text-slate-400">
              Upload your own photo, choose a rider emblem below, or keep your Google
              avatar.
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
        </div>
      </div>

      {/* Optional Direct URL Input */}
      {showUrlBox ? (
        <div className="mt-4 flex gap-2">
          <input
            type="url"
            value={customUrlInput}
            onChange={(e) => setCustomUrlInput(e.target.value)}
            placeholder="https://example.com/my-helmet-avatar.jpg"
            className="flex-1 rounded-xl border border-white/12 bg-[#12151f] px-3 py-2 text-xs text-white outline-none focus:border-orange-400"
          />
          <button
            type="button"
            onClick={applyCustomUrl}
            className="rounded-xl bg-orange-500 px-3.5 py-2 text-xs font-semibold text-zinc-950 hover:bg-orange-400"
          >
            Apply
          </button>
        </div>
      ) : null}

      {uploadError ? (
        <p className="mt-3 text-xs text-rose-300">{uploadError}</p>
      ) : null}

      {/* Preset Rider Badges */}
      <div className="mt-4 border-t border-white/[0.06] pt-4">
        <div className="mb-2.5 text-[11px] font-medium uppercase tracking-wider text-slate-500">
          Or pick a RidePulse emblem
        </div>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          {RIDER_AVATAR_PRESETS.map((preset) => {
            const isSelected = value === preset.dataUri;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  setUploadError(null);
                  onChange(preset.dataUri);
                }}
                className={`flex flex-col items-center gap-1.5 rounded-xl border p-2 text-center transition ${
                  isSelected
                    ? "border-orange-400 bg-orange-500/15 text-white"
                    : "border-white/[0.06] bg-white/[0.02] text-slate-400 hover:border-white/15 hover:text-slate-200"
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={preset.dataUri}
                  alt={preset.label}
                  className="h-10 w-10 rounded-full"
                />
                <span className="text-[10px] font-medium leading-tight">
                  {preset.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
