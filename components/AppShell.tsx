"use client";

import { useEffect, useRef, useState } from "react";
import { Composer } from "@/components/composer/Composer";
import { ChatHeader } from "@/components/header/ChatHeader";
import { Inspector } from "@/components/inspector/Inspector";
import { LG, ShortcutHandler } from "@/components/ShortcutHandler";
import { Sidebar } from "@/components/sidebar/Sidebar";
import { ChatProvider } from "@/components/thread/ChatProvider";
import { MessageList } from "@/components/thread/MessageList";
import { Drawer } from "@/components/ui/Drawer";
import { TooltipProvider } from "@/components/ui/Tooltip";
import { useMediaQuery, WIDE } from "@/hooks/useMediaQuery";
import type { BridgeUIMessage } from "@/lib/chat";
import { createUI, UIContext, useUI, useUIStore, type UIInitial } from "@/stores/ui";

/**
 * Layout tiga kolom (DESIGN.md §3):
 * ≥ 1280 sidebar · thread · inspector; 1024–1279 inspector jadi drawer kanan;
 * < 1024 sidebar juga jadi drawer kiri.
 */
export function AppShell({ initialMessages, ...initial }: UIInitial & { initialMessages: BridgeUIMessage[] }) {
  const [store] = useState(() => createUI(initial));
  return <UIContext.Provider value={store}>
    <Shell chatId={initial.active?.id} initialMessages={initialMessages} />
  </UIContext.Provider>;
}

function Shell({ chatId, initialMessages }: { chatId?: string; initialMessages: BridgeUIMessage[] }) {
  const store = useUIStore();
  const wide = useMediaQuery(WIDE);
  const lg = useMediaQuery(LG);
  const inspectorOpen = useUI((s) => s.inspectorOpen);
  const inspectorDrawerOpen = useUI((s) => s.inspectorDrawerOpen);
  const sidebarDrawerOpen = useUI((s) => s.sidebarDrawerOpen);
  const { setInspectorDrawerOpen, setSidebarDrawerOpen, toggleInspector } = store.getState();

  const shell = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const { flushSettings } = store.getState();
    window.addEventListener("pagehide", flushSettings);
    return () => {
      window.removeEventListener("pagehide", flushSettings);
      void flushSettings();
    };
  }, [store]);

  return (
    <TooltipProvider>
      <ChatProvider chatId={chatId} initialMessages={initialMessages}>
      <ShortcutHandler shell={shell} />
      <div ref={shell} className="flex h-dvh overflow-hidden">
        <aside aria-label="Sidebar" className="hidden shrink-0 border-r border-separator lg:flex">
          <Sidebar searchId="chat-search" />
        </aside>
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

        {/* Tetap ter-mount supaya buka/tutup bisa slide + fade (§6); inert saat tertutup. */}
        <div
          inert={!inspectorOpen}
          className={`hidden shrink-0 overflow-hidden transition-[width,opacity,visibility] duration-200 ease-standard xl:flex ${
            inspectorOpen ? "w-[var(--inspector-w)]" : "invisible w-0 opacity-0"
          }`}
        >
          <div className="shrink-0 border-l border-separator">
            <Inspector onClose={() => toggleInspector(true)} />
          </div>
        </div>
        <Drawer
          side="right"
          title="Inspector"
          open={inspectorDrawerOpen && !wide}
          onOpenChange={setInspectorDrawerOpen}
        >
          <Inspector idPrefix="drawer-" onClose={() => setInspectorDrawerOpen(false)} />
        </Drawer>
      </div>
      </ChatProvider>
    </TooltipProvider>
  );
}
