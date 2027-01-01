"use client";

import { useEffect } from "react";
import { AlertBanner } from "@/components/ui/AlertBanner";
import { useAuthSession } from "@/hooks/useAuthSession";

const AUTO_DISMISS_MS = 5000;

export function GlobalFlashBanner() {
  const { flashMessage, dismissFlash } = useAuthSession();

  useEffect(() => {
    if (!flashMessage || flashMessage.kind === "error") {
      return;
    }
    const timer = window.setTimeout(() => {
      dismissFlash();
    }, AUTO_DISMISS_MS);

    return () => window.clearTimeout(timer);
  }, [flashMessage, dismissFlash]);

  if (!flashMessage) {
    return null;
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pt-4 sm:px-6">
      <AlertBanner
        kind={flashMessage.kind}
        message={flashMessage.text}
        onDismiss={dismissFlash}
      />
    </div>
  );
}
