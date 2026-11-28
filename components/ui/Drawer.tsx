"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { useRef, type ReactNode } from "react";

/** Drawer samping berbasis Radix Dialog: fokus terkunci, Esc menutup, slide + fade (DESIGN.md §6). */
export function Drawer({
  open,
  onOpenChange,
  side,
  title,
  children,
  className = "",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  side: "left" | "right";
  title: string;
  children: ReactNode;
  className?: string;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const opener = useRef<Element | null>(null);
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-overlay data-[state=closed]:animate-fade-out data-[state=open]:animate-fade-in" />
        <Dialog.Content
          ref={panel}
          aria-describedby={undefined}
          // Fokus ke panel, bukan tombol pertama, supaya tooltip tidak terbuka sendiri.
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            opener.current = document.activeElement;
            panel.current?.focus();
          }}
          // Drawer tanpa trigger: Radix tidak mengembalikan fokus ke pembukanya.
          onCloseAutoFocus={(e) => {
            e.preventDefault();
            const { activeElement, body } = document;
            if ((!activeElement || activeElement === body) && opener.current instanceof HTMLElement) opener.current.focus();
          }}
          className={[
            "fixed inset-y-0 z-50 flex max-w-[calc(100vw-48px)] flex-col outline-none",
            side === "left"
              ? "left-0 border-r border-separator data-[state=closed]:animate-drawer-out-left data-[state=open]:animate-drawer-in-left"
              : "right-0 border-l border-separator data-[state=closed]:animate-drawer-out-right data-[state=open]:animate-drawer-in-right",
            className,
          ].join(" ")}
        >
          <Dialog.Title className="sr-only">{title}</Dialog.Title>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export const DrawerClose = Dialog.Close;
