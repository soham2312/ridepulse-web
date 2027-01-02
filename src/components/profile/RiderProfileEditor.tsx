"use client";

import { AtSign, Check, CheckCircle2, X, XCircle } from "lucide-react";
import { useState } from "react";
import { extractApiErrorMessage } from "@/api/client";
import { useUpdateCurrentRiderMutation } from "@/api/riders.api";
import { AvatarPicker } from "@/components/profile/AvatarPicker";
import { POPULAR_MOTORCYCLES } from "@/config/avatars";
import { useAuthSession } from "@/hooks/useAuthSession";
import { useDebouncedUsernameCheck } from "@/hooks/useDebouncedUsernameCheck";
import type { RiderProfile } from "@/types/rider";

export interface RiderProfileEditorProps {
  rider: RiderProfile;
  onCancel: () => void;
  onSaved: () => void;
}

export function RiderProfileEditor({
  rider,
  onCancel,
  onSaved,
}: RiderProfileEditorProps) {
  const { notify } = useAuthSession();
  const [updateRider, { isLoading: isSavingProfile }] =
    useUpdateCurrentRiderMutation();

  const [username, setUsername] = useState<string>(rider.username);
  const [displayName, setDisplayName] = useState<string>(
    rider.displayName ?? ""
  );
  const [avatarUrl, setAvatarUrl] = useState<string | null>(rider.avatarUrl);
  const [bikeModel, setBikeModel] = useState<string>(rider.bikeModel ?? "");

  const usernameCheck = useDebouncedUsernameCheck(username, rider.username);

  const initials = (displayName || username || "RP")
    .replace(/^@/, "")
    .slice(0, 2)
    .toUpperCase();

  const handleResetAndCancel = () => {
    setUsername(rider.username);
    setDisplayName(rider.displayName ?? "");
    setAvatarUrl(rider.avatarUrl);
    setBikeModel(rider.bikeModel ?? "");
    onCancel();
  };

  const handleSave = async () => {
    if (usernameCheck.status !== "available") return;
    try {
      await updateRider({
        username: username.trim(),
        displayName: displayName.trim(),
        avatarUrl,
        bikeModel: bikeModel.trim(),
      }).unwrap();
      notify({
        kind: "success",
        text: "Profile & avatar updated.",
      });
      onSaved();
    } catch (err) {
      notify({
        kind: "error",
        text: extractApiErrorMessage(err, "Failed to update profile."),
      });
    }
  };

  return (
    <div className="relative space-y-6">
      <div className="flex items-center justify-between border-b border-white/[0.07] pb-4">
        <div>
          <h1 className="font-display text-lg font-bold text-white">
            Edit Rider Profile &amp; Garage
          </h1>
          <p className="text-xs text-slate-400">
            Update your avatar, handle, display name, or current motorcycle.
          </p>
        </div>

        <button
          type="button"
          onClick={handleResetAndCancel}
          className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.05] px-3 py-1.5 text-xs font-semibold text-slate-300 transition hover:bg-white/[0.1] hover:text-white"
        >
          <X className="h-3.5 w-3.5" />
          <span>Close</span>
        </button>
      </div>

      <AvatarPicker
        value={avatarUrl}
        fallbackInitials={initials}
        onChange={setAvatarUrl}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-slate-300">
            Rider Handle
          </label>
          <div className="relative">
            <AtSign className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full rounded-xl border border-white/12 bg-[#090b10] py-2.5 pr-9 pl-9 font-mono text-sm text-white outline-none transition focus:border-orange-400"
            />
            <div className="absolute top-1/2 right-3 -translate-y-1/2">
              {usernameCheck.status === "available" ? (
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

        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-slate-300">
            Display Name
          </label>
          <input
            type="text"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="w-full rounded-xl border border-white/12 bg-[#090b10] px-3.5 py-2.5 text-sm text-white outline-none transition focus:border-orange-400"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-slate-300">
            Motorcycle
          </label>
          <input
            type="text"
            value={bikeModel}
            onChange={(e) => setBikeModel(e.target.value)}
            placeholder="e.g. Himalayan 450"
            className="w-full rounded-xl border border-white/12 bg-[#090b10] px-3.5 py-2.5 text-sm text-white outline-none transition focus:border-orange-400"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-[11px] font-medium text-slate-500">
          Popular bikes:
        </span>
        {POPULAR_MOTORCYCLES.map((bike) => (
          <button
            key={bike}
            type="button"
            onClick={() => setBikeModel(bike)}
            className={`rounded-full border px-2.5 py-0.5 text-[11px] transition ${
              bikeModel === bike
                ? "border-orange-400 bg-orange-500/20 text-orange-200"
                : "border-white/10 bg-white/[0.03] text-slate-400 hover:border-white/20 hover:text-white"
            }`}
          >
            {bike}
          </button>
        ))}
      </div>

      <div className="flex items-center justify-end gap-3 border-t border-white/[0.07] pt-4">
        <button
          type="button"
          onClick={handleResetAndCancel}
          className="rounded-xl border border-white/12 px-4 py-2 text-xs font-semibold text-slate-300 transition hover:bg-white/[0.06]"
        >
          Cancel
        </button>
        <button
          type="button"
          disabled={isSavingProfile || usernameCheck.status !== "available"}
          onClick={() => void handleSave()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 px-5 py-2 text-xs font-bold text-zinc-950 shadow-lg shadow-orange-500/20 transition hover:brightness-110 disabled:opacity-50"
        >
          <Check className="h-4 w-4" />
          <span>{isSavingProfile ? "Saving..." : "Save Changes"}</span>
        </button>
      </div>
    </div>
  );
}
