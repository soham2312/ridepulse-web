"use client";

import { AlertTriangle, ArrowLeft, Loader2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useAuthSession } from "@/hooks/useAuthSession";
import {
  consumeGoogleOAuthCallback,
  getGoogleCallbackRedirectUri,
} from "@/lib/googleOAuth";

export default function GoogleAuthCallbackPage() {
  const { handleGoogleTokens } = useAuthSession();
  const processedRef = useRef<boolean>(false);
  const [callbackError, setCallbackError] = useState<{
    code: string;
    message: string;
    redirectUri: string;
  } | null>(null);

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
    <main className="mx-auto flex max-w-md flex-col items-center justify-center px-4 py-28 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-orange-500/30 bg-orange-500/10">
        <Loader2 className="h-7 w-7 animate-spin text-orange-400" />
      </div>
      <h1 className="mt-5 font-display text-xl font-bold text-white">
        Verifying your Google account...
      </h1>
      <p className="mt-1.5 text-sm text-slate-400">
        Connecting to RidePulse and loading your rider session.
      </p>
    </main>
  );
}
