"use client";

import * as DM from "@radix-ui/react-dropdown-menu";
import { Check } from "lucide-react";
import type { ReactNode } from "react";

export const Dropdown = DM.Root;
export const DropdownTrigger = DM.Trigger;
export function DropdownRadioGroup(props: React.ComponentProps<typeof DM.RadioGroup>) {
  return <DM.RadioGroup {...props} role="radiogroup" aria-label="Model" />;
}

const content =
  "z-50 max-h-[var(--radix-dropdown-menu-content-available-height)] min-w-44 max-w-[min(28rem,90vw)] overflow-y-auto rounded-card border border-separator bg-bg p-1 shadow-composer data-[state=closed]:animate-fade-out data-[state=open]:animate-fade-in";
const item =
  "relative flex min-h-[34px] max-sm:min-h-11 cursor-default items-center gap-2 rounded-item px-2.5 text-item text-text outline-none select-none data-[highlighted]:bg-hover data-[disabled]:opacity-30";

export function DropdownContent({
  children,
  align = "start",
  label,
}: {
  children: ReactNode;
  align?: "start" | "center" | "end";
  label?: string;
}) {
  return (
    <DM.Portal>
      <DM.Content align={align} sideOffset={6} className={content} aria-label={label}>
        {children}
      </DM.Content>
    </DM.Portal>
  );
}

export function DropdownItem({
  children,
  onSelect,
  danger,
}: {
  children: ReactNode;
  onSelect?: () => void;
  danger?: boolean;
}) {
  return (
    <DM.Item onSelect={onSelect} className={`${item} ${danger ? "text-danger" : ""}`}>
      {children}
    </DM.Item>
  );
}

export function DropdownRadioItem({ value, children, onSelect }: { value: string; children: ReactNode; onSelect?: () => void }) {
  return (
    <DM.RadioItem role="radio" value={value} onSelect={onSelect} className={`${item} pr-8`}>
      <span className="flex min-w-0 flex-col">{children}</span>
      <DM.ItemIndicator className="absolute right-3 text-accent">
        <Check size={14} strokeWidth={2} aria-hidden />
      </DM.ItemIndicator>
    </DM.RadioItem>
  );
}

export function DropdownLabel({ children }: { children: ReactNode }) {
  return <DM.Label className="px-2.5 pt-2 pb-1 text-caption font-semibold text-secondary">{children}</DM.Label>;
}

export const DropdownSeparator = () => <DM.Separator className="my-1 h-px bg-separator-soft" />;
