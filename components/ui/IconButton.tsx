"use client";

import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { Tooltip } from "./Tooltip";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  /** Wajib: dipakai untuk aria-label dan tooltip (DESIGN.md §2 Ikon, §8). */
  label: string;
  /** Tampilkan tooltip (default true). */
  tooltip?: boolean;
  active?: boolean;
  size?: "md" | "sm";
  children: ReactNode;
};

/** Tombol ikon 34 px (44 px di < 640 px), atau 28 px untuk aksi sekunder. */
export const IconButton = forwardRef<HTMLButtonElement, Props>(function IconButton(
  { label, tooltip = true, active, size = "md", className = "", children, ...rest },
  ref,
) {
  const button = (
    <button
      ref={ref}
      type="button"
      aria-label={label}
      className={[
        "inline-flex shrink-0 items-center justify-center transition-colors duration-150 ease-standard disabled:opacity-30",
        size === "md" ? "size-[34px] rounded-search max-sm:size-11" : "size-7 rounded-btn",
        active ? "bg-accent/10 text-accent" : "text-secondary hover:bg-hover hover:text-text",
        className,
      ].join(" ")}
      {...rest}
    >
      {children}
    </button>
  );
  return tooltip ? <Tooltip label={label}>{button}</Tooltip> : button;
});
