"use client";

import { Menu, PanelRight } from "lucide-react";
import { useState } from "react";
import { IconButton } from "@/components/ui/IconButton";
import { useMediaQuery, WIDE } from "@/hooks/useMediaQuery";
import { findModel, type AssistantMessage } from "@/lib/dummy";
import { formatCompact } from "@/lib/format";
import { billedTokens } from "@/lib/usage";
import { useActiveChat, useUI } from "@/stores/ui";
import { ModelMenu, ProviderSegmented } from "./ProviderSegmented";

export function ChatHeader() {
  const chat = useActiveChat();
  const messages = useUI((s) => s.messages[s.activeChatId]);
  const wide = useMediaQuery(WIDE);
  const inspectorShown = useUI((s) => (wide ? s.inspectorOpen : s.inspectorDrawerOpen));
  const sidebarDrawerOpen = useUI((s) => s.sidebarDrawerOpen);
  const { toggleInspector, setSidebarDrawerOpen } = useUI.getState();

  const usage = (messages ?? [])
    .filter((m): m is AssistantMessage => m.role === "assistant")
    .reduce(
      (acc, m) => {
        const mult = findModel(m.providerId, m.modelId).model?.multiplier ?? 1;
        acc.tokens += m.inputTokens + m.outputTokens;
        acc.billed += billedTokens(m.inputTokens, m.outputTokens, mult);
        return acc;
      },
      { tokens: 0, billed: 0 },
    );

  return (
    <header className="grid h-[var(--header-h)] shrink-0 grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] max-sm:gap-1 border-b border-separator-soft px-4 max-sm:px-2">
      <div className="flex min-w-0 items-center gap-1">
        <IconButton
          label="Buka sidebar"
          className="lg:hidden"
          aria-expanded={sidebarDrawerOpen}
          onClick={() => setSidebarDrawerOpen(true)}
        >
          <Menu size={18} strokeWidth={1.8} aria-hidden />
        </IconButton>
        {chat && <ChatTitle key={chat.id} id={chat.id} title={chat.title} />}
      </div>

      <div className="max-sm:hidden">
        <ProviderSegmented />
      </div>
      <div className="sm:hidden">
        <ModelMenu />
      </div>

      <div className="flex items-center justify-end gap-3">
        <p className="font-mono text-meta whitespace-nowrap text-secondary max-sm:hidden">
          <span className="sr-only">Pemakaian chat ini: </span>
          {formatCompact(usage.tokens)} tok · {formatCompact(usage.billed)} kuota
        </p>
        <IconButton
          label={inspectorShown ? "Tutup inspector" : "Buka inspector"}
          active={inspectorShown}
          aria-expanded={inspectorShown}
          aria-controls="inspector"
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
        className="h-[34px] w-full min-w-0 rounded-item border border-border-input bg-bg px-2 text-title text-text outline-none focus:border-accent"
        onBlur={(e) => {
          const v = e.currentTarget.value.trim();
          if (v) renameChat(id, v);
          setEditing(false);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
          if (e.key === "Escape") setEditing(false);
        }}
      />
    );
  }

  return (
    <h1
      className="truncate px-1 text-title text-text"
      title="Klik dua kali untuk ganti nama"
      onDoubleClick={() => setEditing(true)}
    >
      {title}
    </h1>
  );
}
