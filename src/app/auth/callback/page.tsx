"use client";

import { AlertTriangle, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useAuthSession } from "@/hooks/useAuthSession";
import {
  consumeGoogleOAuthCallback,
  getGoogleCallbackRedirectUri,
} from "@/lib/googleOAuth";

export default function GoogleAuthCallbackPage() {
  const router = useRouter();
  const { handleGoogleTokens } = useAuthSession();
  const processedRef = useRef<boolean>(false);
  const [isSlowWarmup, setIsSlowWarmup] = useState<boolean>(false);
  const [callbackError, setCallbackError] = useState<{
    code: string;
    message: string;
    redirectUri: string;
  } | null>(null);

  useEffect(() => {
    router.prefetch("/");
    router.prefetch("/onboarding");
  }, [router]);

  useEffect(() => {
    const timer = window.setTimeout(() => setIsSlowWarmup(true), 3000);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (processedRef.current) return;
    processedRef.current = true;

    const parsed = consumeGoogleOAuthCallback(
      window.location.hash,
      window.location.search
    );

    // Strip OAuth token fragment from browser URL immediately
    window.history.replaceState(null, "", "/auth/callback");

    if (!parsed.ok) {
      setCallbackError({
        code: parsed.errorCode,
        message: parsed.message,
        redirectUri: parsed.expectedRedirectUri,
      });
      return;
    }

    void handleGoogleTokens({ accessToken: parsed.accessToken }, parsed.mode);
  }, [handleGoogleTokens]);

  if (callbackError) {
    return (
      <main className="mx-auto flex max-w-lg flex-col justify-center px-4 py-20 sm:px-6">
        <div className="space-y-4 rounded-3xl border border-rose-500/35 bg-[#0f1118] p-7 shadow-2xl">
          <div className="flex items-center gap-2.5 text-rose-300">
            <AlertTriangle className="h-5 w-5 shrink-0 text-rose-400" />
            <h1 className="font-display text-lg font-bold text-white">
              Could Not Complete Google Sign-In
            </h1>
          </div>

          <p className="text-sm text-slate-300">{callbackError.message}</p>

          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3.5 text-xs text-slate-400">
            Make sure this exact callback URL is added under{" "}
            <strong className="text-slate-200">Authorized redirect URIs</strong> in
            Google Cloud Console:
            <code className="mt-1.5 block rounded bg-black/40 px-2.5 py-1.5 font-mono text-orange-300">
              {callbackError.redirectUri || getGoogleCallbackRedirectUri()}
            </code>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 px-4 py-2 text-xs font-bold text-zinc-950 hover:bg-orange-400"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Log In</span>
            </Link>
            <Link
              href="/signup"
              className="rounded-xl border border-white/15 px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-white/[0.06]"
            >
              Go to Sign Up
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main
      aria-busy="true"
      aria-label="Signing in and loading your RidePulse hub"
      className="mx-auto max-w-6xl space-y-10 px-4 py-8 sm:px-6"
    >
      {/* Perceived-latency status pill */}
      <div className="flex items-center justify-between rounded-2xl border border-orange-500/25 bg-orange-500/[0.07] px-4 py-2.5 text-xs text-orange-200">
        <div className="flex items-center gap-2.5">
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-orange-400 opacity-75" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-orange-400" />
          </span>
          <span className="font-medium">
            {isSlowWarmup
              ? "Waking up RidePulse API server & syncing your rider session…"
              : "Completing Google sign-in & loading your Ride DNA…"}
          </span>
        </div>
        <span className="hidden font-mono text-[11px] text-orange-300/80 sm:inline">
          Almost ready
        </span>
      </div>

      {/* Hero skeleton matching HomeHero */}
      <section className="rounded-3xl border border-white/[0.08] bg-[#0d1018] p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-center">
          <div className="flex-1 space-y-4">
            <div className="h-6 w-52 animate-pulse rounded-full bg-white/[0.07]" />
            <div className="h-9 w-4/5 animate-pulse rounded-xl bg-white/[0.08]" />
            <div className="h-9 w-3/5 animate-pulse rounded-xl bg-white/[0.06]" />
            <div className="h-4 w-full max-w-xl animate-pulse rounded bg-white/[0.05]" />
            <div className="flex gap-3 pt-2">
              <div className="h-10 w-40 animate-pulse rounded-2xl bg-orange-500/25" />
              <div className="h-10 w-36 animate-pulse rounded-2xl bg-white/[0.07]" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:w-[340px] lg:grid-cols-2">
            {[0, 1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="h-24 animate-pulse rounded-2xl border border-white/[0.06] bg-white/[0.03] p-4"
              />
            ))}
          </div>
        </div>
      </section>

      {/* Filter bar + Trip cards skeleton matching HomePage */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="h-6 w-56 animate-pulse rounded-lg bg-white/[0.08]" />
            <div className="h-4 w-72 animate-pulse rounded bg-white/[0.05]" />
          </div>
          <div className="h-10 w-72 animate-pulse rounded-2xl bg-white/[0.06]" />
        </div>

        <div className="h-12 w-full animate-pulse rounded-2xl bg-white/[0.04]" />

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="h-52 animate-pulse rounded-3xl border border-white/[0.06] bg-[#0e1017] p-6"
            >
              <div className="flex items-center justify-between">
                <div className="h-5 w-24 rounded-full bg-white/[0.08]" />
                <div className="h-5 w-16 rounded-full bg-white/[0.06]" />
              </div>
              <div className="mt-4 h-6 w-2/3 rounded-lg bg-white/[0.08]" />
              <div className="mt-3 h-4 w-4/5 rounded bg-white/[0.05]" />
              <div className="mt-8 flex gap-2">
                <div className="h-5 w-16 rounded-full bg-white/[0.05]" />
                <div className="h-5 w-20 rounded-full bg-white/[0.05]" />
              </div>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
