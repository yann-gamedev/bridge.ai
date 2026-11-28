"use client";

import { useSyncExternalStore } from "react";
import { readTheme, saveTheme, subscribeTheme, type Theme } from "@/lib/theme";

export function useTheme(): [Theme, (theme: Theme) => void] {
  return [useSyncExternalStore(subscribeTheme, readTheme, (): Theme => "system"), saveTheme];
}
