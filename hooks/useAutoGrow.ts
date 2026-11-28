"use client";

import { useLayoutEffect, type RefObject } from "react";

/** Textarea tumbuh 1–`maxRows` baris mengikuti isinya. */
export function useAutoGrow(ref: RefObject<HTMLTextAreaElement | null>, value: string, maxRows = 10) {
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const max = parseFloat(getComputedStyle(el).lineHeight) * maxRows;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, max)}px`;
    el.style.overflowY = el.scrollHeight > max ? "auto" : "hidden";
  }, [ref, value, maxRows]);
}
