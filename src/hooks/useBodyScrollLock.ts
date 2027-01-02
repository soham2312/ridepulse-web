"use client";

import { useEffect } from "react";

/**
 * Locks document.body scrolling while a modal dialog is open so wheel/touch
 * scrolling stays strictly inside the modal card body.
 */
export function useBodyScrollLock(isLocked: boolean): void {
  useEffect(() => {
    if (!isLocked) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isLocked]);
}
