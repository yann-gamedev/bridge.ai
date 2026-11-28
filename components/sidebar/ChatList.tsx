"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ChatItemMenu } from "./ChatItemMenu";
import { groupByDate } from "@/lib/dates";
import { findModel } from "@/config/models";
import type { Chat } from "@/lib/server/chats";
import { useUI } from "@/stores/ui";

export function ChatList({ query }: { query: string }) {
  const chats = useUI((s) => s.chats);
  const closeSidebar = useUI((s) => s.setSidebarDrawerOpen);
  const now = useUI((s) => s.now);
  const q = query.trim().toLowerCase();
  const filtered = q ? chats.filter((c) => c.title.toLowerCase().includes(q)) : chats;

  if (filtered.length === 0) {
    return (
      <p className="px-3 py-2 text-item font-normal text-secondary">
        {q ? "Tidak ada chat yang cocok." : "Belum ada percakapan."}
      </p>
    );
  }

  const pinned = filtered.filter((c) => c.pinned);
  const groups = [
    ...(pinned.length ? [{ group: "Disematkan", items: pinned }] : []),
    ...groupByDate(
      filtered.filter((c) => !c.pinned),
      new Date(now),
    ),
  ];

  return (
    <nav aria-label="Riwayat chat" className="flex flex-col gap-4">
      {groups.map(({ group, items }) => (
        <section key={group} aria-labelledby={`grp-${group}`}>
          <h3 id={`grp-${group}`} className="px-3 pb-1 text-caption font-semibold text-secondary">
            {group}
          </h3>
          <ul className="flex flex-col gap-px">
            {items.map((chat) => (
              <ChatItem key={chat.id} chat={chat} onNavigate={() => closeSidebar(false)} />
            ))}
          </ul>
        </section>
      ))}
    </nav>
  );
}

function ChatItem({ chat, onNavigate }: { chat: Chat; onNavigate: () => void }) {
  const router = useRouter();
  const flushSettings = useUI((s) => s.flushSettings);
  const active = useUI((s) => s.activeChatId === chat.id);
  const renameChat = useUI((s) => s.renameChat);
  const [editing, setEditing] = useState(false);
  const catalog = useUI((s) => s.catalog);
  const model = findModel(chat.providerId, chat.modelId, catalog).model;

  if (editing) {
    return (
      <li className="px-1">
        <input
          autoFocus
          aria-label="Nama chat"
          defaultValue={chat.title}
          className="h-[34px] w-full rounded-item border border-border-input bg-bg px-2 text-item text-text outline-none focus:border-accent"
          onBlur={(e) => {
            const v = e.currentTarget.value.trim();
            if (v) renameChat(chat.id, v);
            setEditing(false);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
            if (e.key === "Escape") setEditing(false);
          }}
        />
      </li>
    );
  }

  return (
    <li
      className={`group relative flex items-center rounded-item ${active ? "bg-selected" : "hover:bg-hover"}`}
    >
      <Link href={`/chat/${chat.id}`} prefetch={false} onNavigate={(event) => {
        event.preventDefault();
        onNavigate();
        if (!active) void flushSettings().then(() => router.push(`/chat/${chat.id}`));
      }}
        aria-current={active ? "page" : undefined}
        className="flex min-h-[44px] min-w-0 flex-1 flex-col justify-center rounded-item py-1.5 pr-9 pl-3 text-left"
      >
        <span className="truncate text-item text-text">{chat.title}</span>
        <span className="truncate text-caption text-secondary">{model?.name ?? chat.modelId}</span>
      </Link>
      <ChatItemMenu chat={chat} onRename={() => setEditing(true)} />
    </li>
  );
}
