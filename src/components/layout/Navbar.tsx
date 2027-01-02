"use client";

import {
  Compass,
  LogIn,
  LogOut,
  Plus,
  User,
  UserPlus,
  Users,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useGetFriendsOverviewQuery } from "@/api/friends.api";
import { useGetPreferencesCatalogQuery } from "@/api/preferences.api";
import { PostRideModal } from "@/components/home/PostRideModal";
import { TripDetailModal } from "@/components/home/TripDetailModal";
import { NotificationBell } from "@/components/notifications/NotificationBell";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { useAuthSession } from "@/hooks/useAuthSession";

export function Navbar() {
  const pathname = usePathname();
  const { rider, isLoadingRider, signOut } = useAuthSession();
  const [isPostModalOpen, setIsPostModalOpen] = useState<boolean>(false);
  const [createdRideId, setCreatedRideId] = useState<number | null>(null);
  const { data: catalogData } = useGetPreferencesCatalogQuery(undefined, {
    skip: !isPostModalOpen,
  });
  const { data: friendsOverview } = useGetFriendsOverviewQuery(undefined, {
    skip: !rider,
  });
  const incomingFriendRequestsCount =
    friendsOverview?.incomingRequests.length ?? 0;

  const initials = (rider?.displayName || rider?.username || "R")
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#07080c]/85 backdrop-blur-xl">
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-3 sm:gap-4 sm:px-6">
        {/* Brand + Primary Navigation */}
        <div className="flex min-w-0 items-center gap-3 sm:gap-6">
          <Link
            href="/"
            className="group flex shrink-0 items-center gap-2 focus:outline-none sm:gap-2.5"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-amber-500 text-zinc-950 shadow-md shadow-orange-500/20 transition group-hover:scale-105 sm:h-9 sm:w-9">
              <Compass className="h-4 w-4 stroke-[2.2] sm:h-5 sm:w-5" />
            </div>
            <div className="flex flex-col">
              <span className="font-display text-sm font-bold tracking-tight text-white sm:text-base">
                Ride<span className="text-orange-400">Pulse</span>
              </span>
              <span className="hidden text-[10px] font-medium uppercase tracking-widest text-slate-400 sm:block">
                Pack & Route Hub
              </span>
            </div>
          </Link>

          <div className="hidden items-center gap-1 md:flex">
            <Link
              href="/"
              className={`rounded-xl px-3.5 py-1.5 text-sm font-medium transition ${
                pathname === "/"
                  ? "bg-white/10 text-white"
                  : "text-slate-400 hover:bg-white/[0.05] hover:text-white"
              }`}
            >
              Explore Trips
            </Link>
            {rider ? (
              <Link
                href="/friends"
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-sm font-medium transition ${
                  pathname === "/friends"
                    ? "bg-white/10 text-white"
                    : "text-slate-400 hover:bg-white/[0.05] hover:text-white"
                }`}
              >
                <Users className="h-3.5 w-3.5" />
                <span>Friends</span>
                {incomingFriendRequestsCount > 0 ? (
                  <span className="rounded-full bg-orange-500 px-1.5 py-0.2 font-mono text-[10px] font-bold text-zinc-950">
                    {incomingFriendRequestsCount}
                  </span>
                ) : null}
              </Link>
            ) : null}
          </div>
        </div>

        {/* Right Side: Theme Toggle + Auth Actions or Rider Pill */}
        <div className="flex min-w-0 items-center gap-1.5 sm:gap-2.5">
          <ThemeToggle />

          {isLoadingRider || (pathname === "/auth/callback" && !rider) ? (
            <div className="h-9 w-28 animate-pulse rounded-full bg-white/[0.07] sm:w-36" />
          ) : rider ? (
            <>
              <Link
                href="/friends"
                aria-label="Friends"
                title="Riding Friends & Requests"
                className="relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/10 bg-[#11131a] text-slate-200 transition hover:border-orange-400/50 hover:bg-[#171a24] hover:text-white md:hidden"
              >
                <Users className="h-4 w-4" />
                {incomingFriendRequestsCount > 0 ? (
                  <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-orange-500 px-1 font-mono text-[10px] font-bold text-zinc-950">
                    {incomingFriendRequestsCount}
                  </span>
                ) : null}
              </Link>

              <NotificationBell
                onOpenRide={(targetRideId) => setCreatedRideId(targetRideId)}
              />

              <button
                type="button"
                onClick={() => setIsPostModalOpen(true)}
                aria-label="Post a Ride"
                className="inline-flex h-9 shrink-0 items-center gap-1 rounded-full bg-gradient-to-r from-orange-500 to-amber-500 px-2.5 text-xs font-bold text-zinc-950 shadow-md shadow-orange-500/20 transition hover:brightness-110 sm:h-auto sm:gap-1.5 sm:px-3.5 sm:py-1.5"
              >
                <Plus className="h-3.5 w-3.5 stroke-[2.6]" />
                <span className="hidden sm:inline">Post a Ride</span>
              </button>

              <Link
                href="/profile"
                className="flex min-w-0 items-center gap-1.5 rounded-full border border-white/10 bg-[#11131a] py-1 pr-2.5 pl-1 transition hover:border-orange-400/50 hover:bg-[#171a24] sm:gap-2.5 sm:pr-3.5 sm:pl-1.5"
                title="View and edit your rider profile & avatar"
              >
                {rider.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={rider.avatarUrl}
                    alt={rider.displayName ?? rider.username}
                    className="h-7 w-7 shrink-0 rounded-full border border-white/15 object-cover"
                  />
                ) : (
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-orange-500/20 text-xs font-bold text-orange-300">
                    {initials}
                  </span>
                )}
                <div className="flex min-w-0 flex-col text-left leading-tight">
                  <span className="max-w-[78px] truncate font-mono text-[11px] font-semibold text-white sm:max-w-[140px] sm:text-xs">
                    @{rider.username}
                  </span>
                  <span className="hidden max-w-[140px] truncate text-[10px] text-slate-400 md:block">
                    {rider.bikeModel || "Edit Profile"}
                  </span>
                </div>
                <User className="hidden h-3.5 w-3.5 text-slate-400" />
              </Link>

              <button
                type="button"
                onClick={signOut}
                aria-label="Sign Out"
                className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-2.5 text-xs font-medium text-slate-300 transition hover:border-white/20 hover:bg-white/[0.08] hover:text-white sm:h-auto sm:px-3 sm:py-1.5"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition sm:px-4 sm:py-2 sm:text-sm ${
                  pathname === "/login"
                    ? "border-white/25 bg-white/10 text-white"
                    : "border-white/12 bg-white/[0.03] text-slate-200 hover:border-white/25 hover:bg-white/[0.08]"
                }`}
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Log In</span>
              </Link>

              <Link
                href="/signup"
                className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-orange-500 to-amber-500 px-3.5 py-1.5 text-xs font-semibold text-zinc-950 shadow-lg shadow-orange-500/20 transition hover:brightness-110 sm:px-4 sm:py-2 sm:text-sm"
              >
                <UserPlus className="h-3.5 w-3.5 stroke-[2.3]" />
                <span>Sign Up</span>
              </Link>
            </>
          )}
        </div>
      </nav>

      {isPostModalOpen ? (
        <PostRideModal
          categories={catalogData?.categories ?? []}
          onClose={() => setIsPostModalOpen(false)}
          onCreated={(newRideId) => {
            setIsPostModalOpen(false);
            setCreatedRideId(newRideId);
          }}
        />
      ) : null}

      {createdRideId !== null ? (
        <TripDetailModal
          rideId={createdRideId}
          onClose={() => setCreatedRideId(null)}
        />
      ) : null}
    </header>
  );
}
