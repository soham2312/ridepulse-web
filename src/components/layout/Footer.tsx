"use client";

import { Compass } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuthSession } from "@/hooks/useAuthSession";

export function Footer() {
  const pathname = usePathname();
  const { rider, isLoadingRider } = useAuthSession();
  const showAuthLinks =
    !isLoadingRider && !rider && pathname !== "/auth/callback";

  return (
    <footer className="mt-16 border-t border-white/[0.07] bg-[#07080c]/90">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 text-xs text-slate-500 sm:flex-row sm:px-6">
        <div className="flex items-center gap-2">
          <Compass className="h-4 w-4 text-orange-400" />
          <span className="font-display font-semibold text-slate-300">
            RidePulse
          </span>
          <span>• Built for group riders, ghats, and open highways.</span>
        </div>

        <div className="flex items-center gap-5">
          <Link href="/" className="transition hover:text-slate-200">
            Explore Trips
          </Link>
          {showAuthLinks ? (
            <>
              <Link href="/login" className="transition hover:text-slate-200">
                Rider Login
              </Link>
              <Link href="/signup" className="transition hover:text-slate-200">
                Create Account
              </Link>
            </>
          ) : null}
        </div>
      </div>
    </footer>
  );
}
