"use client";

import { Activity, Search, SquarePen } from "lucide-react";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { IconButton } from "@/components/ui/IconButton";
import { useUI } from "@/stores/ui";
import { ChatList } from "./ChatList";
import { SidebarFooter } from "./SidebarFooter";

/** Isi sidebar; dipakai sebagai kolom (≥ 1024 px) dan drawer kiri (< 1024 px). */
export function Sidebar({ searchId }: { searchId: string }) {
  const newChat = useUI((s) => s.newChat);
  const creating = useUI((s) => s.creatingChat);
  const chatError = useUI((s) => s.chatError);
  const [query, setQuery] = useState("");
  const scroller = useRef<HTMLDivElement>(null);
  const router = useRouter();

  async function openNewChat() {
    const id = await newChat();
    if (id) router.push(`/chat/${id}`);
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
        <IconButton label="Chat baru" disabled={creating} onClick={() => void openNewChat()}>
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
            className="h-[34px] w-full rounded-search bg-fill-tertiary pr-12 pl-8 text-item font-normal text-text placeholder:text-segment-off max-sm:h-11"
          />
          <kbd className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 font-sans text-caption text-segment-off">
            ⌘K
          </kbd>
        </div>
      </div>

      <div ref={scroller} className="relative min-h-0 flex-1 overflow-y-auto px-2 pb-3">
        {chatError && (
          <p role="alert" className="px-3 py-2 text-meta text-danger">{chatError}</p>
        )}
        <ChatList query={query} scroller={scroller} />
      </div>

      <SidebarFooter />
    </div>
  );
}
