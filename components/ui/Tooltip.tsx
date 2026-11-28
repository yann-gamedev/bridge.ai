"use client";

import * as RT from "@radix-ui/react-tooltip";
import type { ReactNode } from "react";

export const TooltipProvider = ({ children }: { children: ReactNode }) => (
  <RT.Provider delayDuration={400}>{children}</RT.Provider>
);

export function Tooltip({
  label,
  children,
  side = "bottom",
}: {
  label: ReactNode;
  children: ReactNode;
  side?: "top" | "bottom" | "left" | "right";
}) {
  return (
    <RT.Root>
      <RT.Trigger asChild>{children}</RT.Trigger>
      <RT.Portal>
        <RT.Content
          side={side}
          sideOffset={6}
          className="z-50 rounded-btn bg-text px-2 py-1 text-caption text-bg data-[state=delayed-open]:animate-fade-in"
        >
          {label}
        </RT.Content>
      </RT.Portal>
    </RT.Root>
  );
}
