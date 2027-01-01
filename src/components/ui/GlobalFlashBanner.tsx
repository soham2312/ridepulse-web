"use client";

import { AlertBanner } from "@/components/ui/AlertBanner";
import { useAuthSession } from "@/hooks/useAuthSession";

export function GlobalFlashBanner() {
  const { flashMessage, dismissFlash } = useAuthSession();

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
