"use client";

import { Activity, KeyRound, Search, SquarePen } from "lucide-react";
import { useState } from "react";
import { IconButton } from "@/components/ui/IconButton";
import { monthUsage, profile, quota } from "@/lib/dummy";
import { formatCompact } from "@/lib/format";
import { billedTokens } from "@/lib/usage";
import { useUI } from "@/stores/ui";
import { ChatList } from "./ChatList";

/** Isi sidebar; dipakai sebagai kolom (≥ 1024 px) dan drawer kiri (< 1024 px). */
export function Sidebar({ searchId }: { searchId: string }) {
  const newChat = useUI((s) => s.newChat);
  const [query, setQuery] = useState("");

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
        <IconButton label="Chat baru" onClick={newChat}>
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
        <ChatList query={query} />
      </div>

      <SidebarFooter />
    </div>
  );
}

function SidebarFooter() {
  const activeKeys = useUI((s) => Object.values(s.keys).filter((k) => k.status === "configured").length);
  const totalTokens = monthUsage.inputTokens + monthUsage.outputTokens;
  const billed = billedTokens(monthUsage.inputTokens, monthUsage.outputTokens, monthUsage.multiplier);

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

      <div className="flex items-center gap-2.5 px-2.5 pt-1">
        <span
          aria-hidden
          className="inline-flex size-7 shrink-0 items-center justify-center rounded-round bg-fill-tertiary text-caption font-semibold text-text"
        >
          {profile.initials}
        </span>
        <div className="min-w-0">
          <p className="truncate text-item text-text">{profile.name}</p>
          <p className="truncate text-caption text-secondary">
            Bulan ini: {formatCompact(billed)} kuota · {formatCompact(totalTokens)} tok
          </p>
        </div>
      </div>

      {quota.daysLeft < 7 && (
        <p role="status" className="px-2.5 pt-1 text-caption text-warning">
          Kuota hangus {quota.daysLeft} hari lagi · sisa {formatCompact(quota.remainingTokens)} tok
        </p>
      )}
    </footer>
  );
}
