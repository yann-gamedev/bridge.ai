"use client";

import { MoreHorizontal, Pencil, Pin, PinOff, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Dropdown, DropdownContent, DropdownItem, DropdownTrigger } from "@/components/ui/Dropdown";
import type { Chat } from "@/lib/server/chats";
import { useUI, useUIStore } from "@/stores/ui";

export function ChatItemMenu({ chat, onRename }: { chat: Chat; onRename: () => void }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const active = useUI((s) => s.activeChatId === chat.id);
  const { deleteChat, togglePin } = useUIStore().getState();
  const router = useRouter();

  async function remove() {
    if (await deleteChat(chat.id) && active) router.replace("/");
  }

  return (
      <Dropdown open={menuOpen} onOpenChange={setMenuOpen}>
        <DropdownTrigger asChild>
          <button
            type="button"
            aria-label={`Menu untuk ${chat.title}`}
            className={`absolute right-1.5 inline-flex size-[34px] items-center justify-center rounded-btn text-segment-off hover:bg-hover hover:text-text focus-visible:opacity-100 group-focus-within:opacity-100 group-hover:opacity-100 max-lg:opacity-100 max-sm:right-0.5 max-sm:size-11 ${menuOpen ? "opacity-100" : "opacity-0"}`}
          >
            <MoreHorizontal size={16} strokeWidth={1.8} aria-hidden />
          </button>
        </DropdownTrigger>
        <DropdownContent align="end" label="Aksi chat">
          <DropdownItem onSelect={onRename}>
            <Pencil size={14} strokeWidth={1.8} aria-hidden /> Ganti nama
          </DropdownItem>
          <DropdownItem onSelect={() => togglePin(chat.id, !chat.pinned)}>
            {chat.pinned ? (
              <PinOff size={14} strokeWidth={1.8} aria-hidden />
            ) : (
              <Pin size={14} strokeWidth={1.8} aria-hidden />
            )}
            {chat.pinned ? "Lepas sematan" : "Pin"}
          </DropdownItem>
          <DropdownItem danger onSelect={() => void remove()}>
            <Trash2 size={14} strokeWidth={1.8} aria-hidden /> Hapus
          </DropdownItem>
        </DropdownContent>
      </Dropdown>
  );
}
