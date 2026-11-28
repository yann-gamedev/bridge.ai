"use client";

import * as Radix from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import type { ReactNode } from "react";

export function Dialog({ trigger, title, description, open, onOpenChange, onCloseAutoFocus, children }: {
  trigger?: ReactNode;
  open?: boolean;
  title: string;
  description: string;
  onOpenChange?: (open: boolean) => void;
  onCloseAutoFocus?: (event: Event) => void;
  children: ReactNode;
}) {
  return (
    <Radix.Root open={open} onOpenChange={onOpenChange}>
      {trigger && <Radix.Trigger asChild>{trigger}</Radix.Trigger>}
      <Radix.Portal>
        <Radix.Overlay className="fixed inset-0 z-60 bg-overlay data-[state=closed]:animate-fade-out data-[state=open]:animate-fade-in" />
        <Radix.Content data-modal onCloseAutoFocus={onCloseAutoFocus} className="fixed top-1/2 left-1/2 z-70 max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-[560px] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-modal border border-separator bg-bg p-5 shadow-composer data-[state=closed]:animate-modal-out data-[state=open]:animate-modal-in">
          <div className="flex items-center justify-between gap-4">
            <Radix.Title className="text-title">{title}</Radix.Title>
            <Radix.Close aria-label="Tutup" className="grid size-9 max-sm:size-11 place-items-center rounded-item text-secondary hover:bg-hover">
              <X size={18} aria-hidden />
            </Radix.Close>
          </div>
          {children}
          <Radix.Description className="mt-4 text-meta text-secondary">{description}</Radix.Description>
        </Radix.Content>
      </Radix.Portal>
    </Radix.Root>
  );
}
