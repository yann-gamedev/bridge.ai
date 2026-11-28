"use client";

import { Download, Menu, PanelRight } from "lucide-react";
import { useState } from "react";
import { useBridgeChat } from "@/components/thread/ChatProvider";
import { useExportChat } from "@/components/thread/useExportChat";
import { IconButton } from "@/components/ui/IconButton";
import { useMediaQuery, WIDE } from "@/hooks/useMediaQuery";
import { useActiveChat, useUI, useUIStore } from "@/stores/ui";
import { ChatUsage } from "./ChatUsage";
import { ModelMenu } from "./ModelMenu";
import { ProviderSegmented } from "./ProviderSegmented";

export function ChatHeader() {
  const chat = useActiveChat();
  const { messages } = useBridgeChat();
  const exportChat = useExportChat();
  const wide = useMediaQuery(WIDE);
  const inspectorShown = useUI((s) => (wide ? s.inspectorOpen : s.inspectorDrawerOpen));
  const sidebarDrawerOpen = useUI((s) => s.sidebarDrawerOpen);
  const { toggleInspector, setSidebarDrawerOpen } = useUIStore().getState();

  return (
    <header className="grid h-[var(--header-h)] shrink-0 grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,max-content)_minmax(10rem,1fr)] max-sm:gap-1 border-b border-separator-soft px-4 max-sm:px-2">
      <div className="flex min-w-0 items-center gap-1">
        <IconButton
          label="Buka sidebar"
          className="lg:hidden"
          aria-expanded={sidebarDrawerOpen}
          onClick={() => setSidebarDrawerOpen(true)}
        >
          <Menu size={18} strokeWidth={1.8} aria-hidden />
        </IconButton>
        {chat ? <ChatTitle key={chat.id} id={chat.id} title={chat.title} /> : <h1 className="sr-only">Chat baru</h1>}
      </div>

      <div className="min-w-0 max-sm:hidden">
        <ProviderSegmented />
      </div>
      <div className="sm:hidden">
        <ModelMenu />
      </div>

      <div className="flex items-center justify-end gap-1">
        <ChatUsage />
        <IconButton label="Ekspor Markdown" className="max-sm:hidden" disabled={!messages.length} onClick={exportChat}>
          <Download size={17} strokeWidth={1.8} aria-hidden />
        </IconButton>
        <IconButton
          label={inspectorShown ? "Tutup inspector" : "Buka inspector"}
          active={inspectorShown}
          aria-expanded={inspectorShown}
          aria-controls={wide ? "inspector" : inspectorShown ? "drawer-inspector" : undefined}
          onClick={() => toggleInspector(wide)}
        >
          <PanelRight size={18} strokeWidth={1.8} aria-hidden />
        </IconButton>
      </div>
    </header>
  );
}

function ChatTitle({ id, title }: { id: string; title: string }) {
  const renameChat = useUI((s) => s.renameChat);
  const [editing, setEditing] = useState(false);

  if (editing) {
    return (
      <input
        autoFocus
        aria-label="Nama chat"
        defaultValue={title}
        className="h-[34px] max-sm:h-11 w-full min-w-0 rounded-item border border-border-input bg-bg px-2 text-title text-text outline-none focus:border-accent"
        onBlur={(e) => {
          const v = e.currentTarget.value.trim();
          if (v) renameChat(id, v);
          setEditing(false);
        }}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing) return;
          if (e.key === "Enter") e.currentTarget.blur();
          if (e.key === "Escape") {
            // Esc membatalkan ganti nama, bukan menghentikan streaming.
            e.preventDefault();
            setEditing(false);
          }
        }}
      />
    );
  }

  return (
    <h1 className="min-w-0 text-title text-text">
      <button
        type="button"
        title="Klik dua kali untuk ganti nama"
        className="block min-h-[34px] max-w-full truncate rounded-item px-1 text-left max-sm:min-h-11"
        onDoubleClick={() => setEditing(true)}
        // detail 0 = Enter/Spasi: keyboard tidak punya klik dua kali.
        onClick={(e) => { if (e.detail === 0) setEditing(true); }}
      >
        {title}<span className="sr-only">, ganti nama</span>
      </button>
    </h1>
  );
}
