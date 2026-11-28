"use client";

import { useRouter } from "next/navigation";
import { useEffect, type RefObject } from "react";
import { isWide } from "@/hooks/useMediaQuery";
import { matchShortcut } from "@/lib/shortcuts";
import { useUIStore } from "@/stores/ui";

export const LG = "(min-width: 1024px)";

/**
 * Shortcut global (DESIGN.md §7). Esc streaming ada di ChatProvider, Esc dialog
 * dan drawer ditangani Radix, Enter dan ↑ di Composer.
 */
export function ShortcutHandler({ shell }: { shell: RefObject<HTMLElement | null> }) {
  const store = useUIStore();
  const router = useRouter();

  useEffect(() => {
    function focusSearch() {
      const s = store.getState();
      const sidebarVisible = window.matchMedia(LG).matches;
      s.setInspectorDrawerOpen(false);
      if (!sidebarVisible) s.setSidebarDrawerOpen(true);
      // Tunggu drawer ter-render (atau drawer inspector melepas fokus).
      setTimeout(() => {
        const input = sidebarVisible
          ? shell.current?.querySelector<HTMLInputElement>("#chat-search")
          : document.getElementById("chat-search-drawer") as HTMLInputElement | null;
        input?.focus();
        input?.select();
      }, 50);
    }

    async function openNewChat() {
      const id = await store.getState().newChat();
      if (id) router.push(`/chat/${id}`);
    }

    function onKey(e: KeyboardEvent) {
      const shortcut = matchShortcut(e);
      if (shortcut === null) return;
      const { catalog, providerId, selectModel, setSidebarDrawerOpen, toggleInspector } = store.getState();
      const provider = typeof shortcut === "number" ? catalog.filter((p) => p.models.length > 0)[shortcut] : undefined;
      // Tidak ada provider di indeks itu: biarkan browser memakai shortcut-nya.
      if (typeof shortcut === "number" && !provider) return;

      // Aksi browser tetap dicegah saat dialog/menu terbuka, tapi shortcut tidak dijalankan.
      e.preventDefault();
      if (e.repeat || document.querySelector('[data-modal], [role="menu"][data-state="open"]')) return;

      if (shortcut === "search") focusSearch();
      else if (shortcut === "new") void openNewChat();
      else if (shortcut === "inspector") {
        setSidebarDrawerOpen(false);
        toggleInspector(isWide());
      } else if (provider && provider.id !== providerId) {
        selectModel(provider.id, provider.models[0].id);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [store, router, shell]);

  return null;
}
