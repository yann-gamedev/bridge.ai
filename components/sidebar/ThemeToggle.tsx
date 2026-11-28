"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useId } from "react";
import { useTheme } from "@/hooks/useTheme";

const options = [
  { value: "system", label: "Sistem", Icon: Monitor },
  { value: "light", label: "Terang", Icon: Sun },
  { value: "dark", label: "Gelap", Icon: Moon },
] as const;

/** Pilihan tema; radio native supaya panah keyboard dan status terbaca otomatis. */
export function ThemeToggle() {
  const [theme, setTheme] = useTheme();
  const name = useId();
  return (
    <div role="radiogroup" aria-label="Tema tampilan" className="mx-1 flex gap-0.5 rounded-search bg-fill-tertiary p-0.5">
      {options.map(({ value, label, Icon }) => (
        <label
          key={value}
          className={`relative flex min-h-[34px] flex-1 items-center justify-center gap-1.5 rounded-btn text-meta font-medium max-sm:min-h-11 ${
            theme === value ? "bg-bg text-text shadow-segment" : "text-segment-off hover:text-text"
          }`}
        >
          <input
            type="radio"
            name={name}
            checked={theme === value}
            onChange={() => setTheme(value)}
            className="absolute inset-0 appearance-none rounded-btn"
          />
          <Icon size={14} strokeWidth={1.8} aria-hidden />
          {label}
        </label>
      ))}
    </div>
  );
}
