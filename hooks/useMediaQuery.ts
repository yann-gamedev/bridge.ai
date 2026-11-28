"use client";

import { useSyncExternalStore } from "react";

/** `false` saat render server; nilai sebenarnya setelah hidrasi. */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const mql = window.matchMedia(query);
      mql.addEventListener("change", onChange);
      return () => mql.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

/** Tiga kolom (DESIGN.md §3). */
export const WIDE = "(min-width: 1280px)";

export function isWide(): boolean {
  return window.matchMedia(WIDE).matches;
}
