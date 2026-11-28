"use client";

import { useEffect } from "react";
import { Composer } from "@/components/composer/Composer";
import { ChatHeader } from "@/components/header/ChatHeader";
import { Inspector } from "@/components/inspector/Inspector";
import { Sidebar } from "@/components/sidebar/Sidebar";
import { ChatProvider } from "@/components/thread/ChatProvider";
import { MessageList } from "@/components/thread/MessageList";
import { Drawer } from "@/components/ui/Drawer";
import { TooltipProvider } from "@/components/ui/Tooltip";
import { isWide, useMediaQuery, WIDE } from "@/hooks/useMediaQuery";
import type { ProviderKeyInfo } from "@/lib/chat";
import { useUI } from "@/stores/ui";

const LG = "(min-width: 1024px)";

/**
 * Layout tiga kolom (DESIGN.md §3):
 * ≥ 1280 sidebar · thread · inspector; 1024–1279 inspector jadi drawer kanan;
 * < 1024 sidebar juga jadi drawer kiri.
 */
export function AppShell({ keys }: { keys: ProviderKeyInfo[] }) {
  const wide = useMediaQuery(WIDE);
  const lg = useMediaQuery(LG);
  const inspectorOpen = useUI((s) => s.inspectorOpen);
  const inspectorDrawerOpen = useUI((s) => s.inspectorDrawerOpen);
  const sidebarDrawerOpen = useUI((s) => s.sidebarDrawerOpen);
  const { setInspectorDrawerOpen, setSidebarDrawerOpen, toggleInspector } = useUI.getState();

  useShortcuts();

  // Status key dihitung server (app/page.tsx); hanya status + last4 yang sampai ke klien.
  useEffect(() => {
    useUI.getState().setKeys(keys);
  }, [keys]);

  return (
    <TooltipProvider>
      <ChatProvider>
      <div className="flex h-dvh overflow-hidden">
        <div className="hidden shrink-0 border-r border-separator lg:flex">
          <Sidebar searchId="chat-search" />
        </div>
        <Drawer
          side="left"
          title="Sidebar"
          open={sidebarDrawerOpen && !lg}
          onOpenChange={setSidebarDrawerOpen}
        >
          <Sidebar searchId="chat-search-drawer" />
        </Drawer>

        <main className="flex min-w-0 flex-1 flex-col">
          <ChatHeader />
          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
            <MessageList />
            <div className="sticky bottom-0 mt-auto bg-bg pt-2">
              <Composer />
            </div>
          </div>
        </main>

        {inspectorOpen && (
          <div className="hidden shrink-0 border-l border-separator xl:flex">
            <Inspector onClose={() => toggleInspector(true)} />
          </div>
        )}
        <Drawer
          side="right"
          title="Inspector"
          open={inspectorDrawerOpen && !wide}
          onOpenChange={setInspectorDrawerOpen}
        >
          <Inspector onClose={() => setInspectorDrawerOpen(false)} />
        </Drawer>
      </div>
      </ChatProvider>
    </TooltipProvider>
  );
}

/** ⌘/Ctrl K: cari chat · ⌘/Ctrl .: toggle inspector. Shortcut lain menyusul di M6. */
function useShortcuts() {
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (!(e.metaKey || e.ctrlKey)) return;
      const key = e.key.toLowerCase();
      if (key === "k") {
        e.preventDefault();
        if (window.matchMedia(LG).matches) {
          document.getElementById("chat-search")?.focus();
        } else {
          useUI.getState().setSidebarDrawerOpen(true);
          setTimeout(() => document.getElementById("chat-search-drawer")?.focus(), 50);
        }
      } else if (key === ".") {
        e.preventDefault();
        useUI.getState().toggleInspector(isWide());
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}
