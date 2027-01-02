"use client";

import { AlertTriangle, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { ENV } from "@/config/env";
import {
  buildGoogleOAuthRedirectUrl,
  type AuthIntentMode,
} from "@/lib/googleOAuth";

export interface GoogleAuthButtonProps {
  mode: AuthIntentMode;
  isLoading?: boolean;
}

export function GoogleAuthButton({
  mode,
  isLoading = false,
}: GoogleAuthButtonProps) {
  const [isRedirecting, setIsRedirecting] = useState<boolean>(false);
  const [localError, setLocalError] = useState<string | null>(null);

  // Warm up the backend while the rider is on /login or /signup to reduce cold-start delay on callback
  useEffect(() => {
    void fetch(`${ENV.API_BASE_URL}/api/health`, { mode: "cors" }).catch(
      () => undefined
    );
  }, []);

  if (!ENV.GOOGLE_CLIENT_ID) {
    return (
      <div className="rounded-2xl border border-amber-500/35 bg-amber-500/10 p-4 text-xs leading-relaxed text-amber-200">
        <div className="flex items-center gap-2 font-semibold text-amber-100">
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
          <span>Google Client ID Missing</span>
        </div>
        <p className="mt-1">
          Set <code className="font-mono">NEXT_PUBLIC_GOOGLE_CLIENT_ID</code> in Vercel
          Environment Variables and redeploy.
        </p>
      </div>
    );
  }

  if (!ENV.IS_GOOGLE_CLIENT_ID_VALID) {
    return (
      <div className="rounded-2xl border border-rose-500/35 bg-rose-500/10 p-4 text-xs leading-relaxed text-rose-200">
        <div className="flex items-center gap-2 font-semibold text-rose-100">
          <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" />
          <span>Invalid Google OAuth Client ID Format</span>
        </div>
        <p className="mt-1">
          <code className="font-mono">NEXT_PUBLIC_GOOGLE_CLIENT_ID</code> must end with{" "}
          <code className="font-mono">.apps.googleusercontent.com</code>. Update it in
          Vercel and trigger a redeploy.
        </p>
      </div>
    );
  }

  const handleClick = () => {
    setLocalError(null);
    setIsRedirecting(true);
    try {
      const redirectUrl = buildGoogleOAuthRedirectUrl(mode);
      window.location.assign(redirectUrl);
    } catch (err) {
      setIsRedirecting(false);
      setLocalError(
        err instanceof Error ? err.message : "Failed to redirect to Google Sign-In."
      );
    }
  };

  const busy = isLoading || isRedirecting;
  const label =
    mode === "signup" ? "Continue with Google to Sign Up" : "Log In with Google";

  return (
    <div className="space-y-3">
      <button
        type="button"
        onClick={handleClick}
        disabled={busy}
        className="group relative flex w-full items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 text-sm font-semibold text-zinc-900 shadow-xl shadow-black/20 transition hover:bg-slate-100 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-65"
      >
        {busy ? (
          <>
            <Loader2 className="h-5 w-5 animate-spin text-orange-600" />
            <span>Redirecting to Google...</span>
          </>
        ) : (
          <>
            <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.58-1.14 2.92-2.4 3.82v3.18h3.88c2.27-2.09 3.54-5.17 3.54-9.24Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.18c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.29C3.26 21.3 7.31 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.11a7.2 7.2 0 0 1 0-4.22V6.6H1.29a12 12 0 0 0 0 10.8l3.99-3.29Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.6l3.99 3.29c.95-2.85 3.6-4.96 6.72-4.96Z"
              />
            </svg>
            <span>{label}</span>
          </>
        )}
      </button>

      {localError ? (
        <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
          {localError}
        </p>
      ) : null}
    </div>
  );
}
