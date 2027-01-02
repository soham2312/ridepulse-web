"use client";

import type { ReactNode } from "react";
import { createPortal } from "react-dom";

/**
 * Renders modal overlays directly under `document.body` so ancestor
 * `backdrop-filter` (e.g. sticky Navbar `backdrop-blur-xl`), `transform`,
 * or `filter` rules never trap `position: fixed` descendants.
 */
export function ModalPortal({ children }: { children: ReactNode }) {
  if (typeof document === "undefined") {
    return null;
  }
  return createPortal(children, document.body);
}
