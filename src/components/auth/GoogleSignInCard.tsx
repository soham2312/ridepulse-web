"use client";

import { useEffect, useRef } from "react";
import { ENV } from "@/config/env";

export interface GoogleSignInCardProps {
  isRestoringSession: boolean;
  onCredential: (credential: string) => void;
}

export function GoogleSignInCard({
  isRestoringSession,
  onCredential,
}: GoogleSignInCardProps) {
  const buttonContainerRef = useRef<HTMLDivElement | null>(null);
  const callbackRef = useRef(onCredential);
  callbackRef.current = onCredential;

  useEffect(() => {
    if (!ENV.GOOGLE_CLIENT_ID || isRestoringSession) {
      return;
    }

    const mountButton = (): boolean => {
      if (!window.google || !buttonContainerRef.current) {
        return false;
      }
      window.google.accounts.id.initialize({
        client_id: ENV.GOOGLE_CLIENT_ID,
        callback: ({ credential }) => {
          callbackRef.current(credential);
        },
      });
      buttonContainerRef.current.innerHTML = "";
      window.google.accounts.id.renderButton(buttonContainerRef.current, {
        theme: "filled_black",
        size: "large",
        shape: "pill",
        text: "signin_with",
      });
      return true;
    };

    if (mountButton()) {
      return;
    }

    const intervalId = window.setInterval(() => {
      if (mountButton()) {
        window.clearInterval(intervalId);
      }
    }, 200);

    return () => window.clearInterval(intervalId);
  }, [isRestoringSession]);

  return (
    <section className="rounded-3xl border border-zinc-800/90 bg-zinc-900/60 p-6 sm:p-7">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1.5">
          <h2 className="text-lg font-semibold text-white">
            Rider Sign-In
          </h2>
          <p className="max-w-lg text-sm text-zinc-400">
            Passwordless Google authentication — we only store your rider handle,
            bike model, and two-level riding preferences.
          </p>
        </div>

        <div className="shrink-0">
          {isRestoringSession ? (
            <div className="h-10 w-48 animate-pulse rounded-full bg-zinc-800" />
          ) : ENV.GOOGLE_CLIENT_ID ? (
            <div ref={buttonContainerRef} className="min-h-10" />
          ) : (
            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200">
              Configure <code>NEXT_PUBLIC_GOOGLE_CLIENT_ID</code> in Vercel to enable
              Google Sign-In.
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
