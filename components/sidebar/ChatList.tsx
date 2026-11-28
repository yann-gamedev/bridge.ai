"use client";

import { MoreHorizontal, Pencil, Pin, PinOff, Trash2 } from "lucide-react";
import { useState } from "react";
import { Dropdown, DropdownContent, DropdownItem, DropdownTrigger } from "@/components/ui/Dropdown";
import { groupByDate } from "@/lib/dates";
import { findModel } from "@/config/models";
import { DUMMY_NOW, type Chat } from "@/lib/dummy";
import { useUI } from "@/stores/ui";

export function ChatList({ query }: { query: string }) {
  const chats = useUI((s) => s.chats);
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
      DUMMY_NOW,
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
              <ChatItem key={chat.id} chat={chat} />
            ))}
          </ul>
        </section>
      ))}
    </nav>
  );
}

function ChatItem({ chat }: { chat: Chat }) {
  const active = useUI((s) => s.activeChatId === chat.id);
  const { selectChat, renameChat, togglePin, deleteChat } = useUI.getState();
  const [editing, setEditing] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const model = findModel(chat.providerId, chat.modelId).model;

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
      <button
        type="button"
        onClick={() => selectChat(chat.id)}
        aria-current={active ? "page" : undefined}
        className="flex min-h-[44px] min-w-0 flex-1 flex-col justify-center rounded-item py-1.5 pr-9 pl-3 text-left"
      >
        <span className="truncate text-item text-text">{chat.title}</span>
        <span className="truncate text-caption text-secondary">{model?.name}</span>
      </button>
      <Dropdown open={menuOpen} onOpenChange={setMenuOpen}>
        <DropdownTrigger asChild>
          <button
            type="button"
            aria-label={`Menu untuk ${chat.title}`}
            className={`absolute right-1.5 inline-flex size-7 items-center justify-center rounded-btn text-secondary hover:bg-hover hover:text-text focus-visible:opacity-100 group-focus-within:opacity-100 group-hover:opacity-100 max-lg:opacity-100 ${menuOpen ? "opacity-100" : "opacity-0"}`}
          >
            <MoreHorizontal size={16} strokeWidth={1.8} aria-hidden />
          </button>
        </DropdownTrigger>
        <DropdownContent align="end" label="Aksi chat">
          <DropdownItem onSelect={() => setEditing(true)}>
            <Pencil size={14} strokeWidth={1.8} aria-hidden /> Ganti nama
          </DropdownItem>
          <DropdownItem onSelect={() => togglePin(chat.id)}>
            {chat.pinned ? (
              <PinOff size={14} strokeWidth={1.8} aria-hidden />
            ) : (
              <Pin size={14} strokeWidth={1.8} aria-hidden />
            )}
            {chat.pinned ? "Lepas sematan" : "Pin"}
          </DropdownItem>
          <DropdownItem danger onSelect={() => deleteChat(chat.id)}>
            <Trash2 size={14} strokeWidth={1.8} aria-hidden /> Hapus
          </DropdownItem>
        </DropdownContent>
      </Dropdown>
    </li>
  );
}
