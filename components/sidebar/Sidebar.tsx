"use client";

import { Activity, KeyRound, Search, SquarePen } from "lucide-react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { IconButton } from "@/components/ui/IconButton";
import { useUI } from "@/stores/ui";
import { ChatList } from "./ChatList";

/** Isi sidebar; dipakai sebagai kolom (≥ 1024 px) dan drawer kiri (< 1024 px). */
export function Sidebar({ searchId }: { searchId: string }) {
  const createChat = useUI((s) => s.createChat);
  const chatError = useUI((s) => s.chatError);
  const [query, setQuery] = useState("");
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState(false);
  const router = useRouter();

  async function newChat() {
    setCreating(true);
    setCreateError(false);
    try {
      router.push(`/chat/${await createChat()}`);
    } catch {
      setCreateError(true);
      setCreating(false);
    }
  }

  return (
    <div className="flex h-full w-[var(--sidebar-w-min)] flex-col bg-sidebar xl:w-[var(--sidebar-w-max)]">
      <div className="flex h-[var(--header-h)] shrink-0 items-center gap-2.5 px-4">
        <span
          aria-hidden
          className="inline-flex size-7 items-center justify-center rounded-item bg-text text-bg"
        >
          <Activity size={16} strokeWidth={2} />
        </span>
        <span className="flex-1 text-title">Bridge</span>
        <IconButton label="Chat baru" disabled={creating} onClick={() => void newChat()}>
          <SquarePen size={17} strokeWidth={1.8} aria-hidden />
        </IconButton>
      </div>

      <div className="px-3 pb-3">
        <label htmlFor={searchId} className="sr-only">
          Cari chat
        </label>
        <div className="relative">
          <Search
            size={14}
            strokeWidth={2}
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-secondary"
          />
          <input
            id={searchId}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari"
            className="h-[34px] w-full rounded-search bg-fill-tertiary pr-12 pl-8 text-item font-normal text-text placeholder:text-secondary max-sm:h-11"
          />
          <kbd className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 font-sans text-caption text-secondary">
            ⌘K
          </kbd>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
        {(chatError || createError) && (
          <p role="alert" className="px-3 py-2 text-meta text-danger">{chatError || "Chat baru gagal dibuat."}</p>
        )}
        <ChatList query={query} />
      </div>

      <SidebarFooter />
    </div>
  );
}

function SidebarFooter() {
  const activeKeys = useUI((s) => Object.values(s.keys).filter((k) => k.status === "configured").length);

  return (
    <footer className="flex shrink-0 flex-col gap-1 border-t border-separator px-2 pt-2 pb-3">
      <button
        type="button"
        className="flex min-h-[34px] items-center gap-2.5 rounded-item px-2.5 text-item text-text hover:bg-hover max-sm:min-h-11"
      >
        <KeyRound size={16} strokeWidth={1.8} aria-hidden className="text-secondary" />
        <span className="flex-1 text-left">API Keys</span>
        <span className="rounded-pill bg-success-bg px-2 py-0.5 text-caption font-semibold text-success-text">
          {activeKeys} aktif
        </span>
      </button>

    </footer>
  );
}
