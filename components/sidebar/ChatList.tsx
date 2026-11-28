"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState, type CSSProperties, type RefObject } from "react";
import { ChatItemMenu } from "./ChatItemMenu";
import { groupByDate } from "@/lib/dates";
import { findModel } from "@/config/models";
import type { Chat } from "@/lib/server/chats";
import {
  GROUP_HEADER_HEIGHT,
  layoutGroups,
  renderedIndexes,
  ROW_HEIGHT,
  ROW_PITCH,
  VIRTUALIZE_AFTER,
  visibleRange,
} from "@/lib/virtual";
import { useUI } from "@/stores/ui";

type Group = { group: string; items: Chat[] };

export function ChatList({ query, scroller }: { query: string; scroller: RefObject<HTMLDivElement | null> }) {
  const chats = useUI((s) => s.chats);
  const now = useUI((s) => s.now);
  const q = query.trim().toLowerCase();

  const groups = useMemo<Group[]>(() => {
    const filtered = q ? chats.filter((c) => c.title.toLowerCase().includes(q)) : chats;
    const pinned = filtered.filter((c) => c.pinned);
    return [
      ...(pinned.length ? [{ group: "Disematkan", items: pinned }] : []),
      ...groupByDate(filtered.filter((c) => !c.pinned), new Date(now)),
    ];
  }, [chats, now, q]);
  const total = groups.reduce((sum, { items }) => sum + items.length, 0);

  return (
    <>
      <p role="status" className="sr-only">{q ? `${total} chat ditemukan.` : ""}</p>
      {total === 0 ? (
        <p className="px-3 py-2 text-item font-normal text-secondary">
          {q ? "Tidak ada chat yang cocok." : "Belum ada percakapan."}
        </p>
      ) : total > VIRTUALIZE_AFTER ? (
        <VirtualGroups groups={groups} scroller={scroller} />
      ) : (
        <nav aria-label="Riwayat chat" className="flex flex-col gap-4">
          {groups.map(({ group, items }) => (
            <GroupSection key={group} title={group}>
              <ul className="flex flex-col gap-px">
                {items.map((chat) => <ChatItem key={chat.id} chat={chat} />)}
              </ul>
            </GroupSection>
          ))}
        </nav>
      )}
    </>
  );
}

function GroupSection({ title, style, children }: { title: string; style?: CSSProperties; children: React.ReactNode }) {
  const id = useId();
  return (
    <section aria-labelledby={id} style={style} className={style && "absolute inset-x-0"}>
      <h3 id={id} style={{ height: GROUP_HEADER_HEIGHT }} className="px-3 text-caption font-semibold text-secondary">
        {title}
      </h3>
      {children}
    </section>
  );
}

/**
 * > 200 chat: hanya baris di sekitar area terlihat yang ada di DOM. Semua judul
 * grup tetap dirender, posisi baris diberitahukan lewat aria-setsize/aria-posinset,
 * dan baris yang sedang fokus tidak dilepas saat digulir.
 */
function VirtualGroups({ groups, scroller }: { groups: Group[]; scroller: RefObject<HTMLDivElement | null> }) {
  const nav = useRef<HTMLElement>(null);
  const activeChatId = useUI((s) => s.activeChatId);
  const [view, setView] = useState({ scrollTop: 0, viewport: 800 });
  const [focusedId, setFocusedId] = useState("");
  const { boxes, height } = useMemo(() => layoutGroups(groups.map(({ items }) => items.length)), [groups]);

  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const measure = () => {
      const offset = nav.current?.offsetTop ?? 0;
      // Dibulatkan ke baris supaya render ulang hanya saat rentang berubah.
      const scrollTop = Math.floor((el.scrollTop - offset) / ROW_PITCH) * ROW_PITCH;
      const viewport = el.clientHeight + ROW_PITCH;
      setView((v) => v.scrollTop === scrollTop && v.viewport === viewport ? v : { scrollTop, viewport });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    el.addEventListener("scroll", measure, { passive: true });
    return () => {
      observer.disconnect();
      el.removeEventListener("scroll", measure);
    };
  }, [scroller]);

  // Saat dibuka: gulir ke chat aktif bila berada di luar area terlihat. Bukan layout effect,
  // karena ref milik induk (scroller) baru terpasang setelah layout effect anak.
  const initial = useRef({ groups, boxes, activeChatId });
  useEffect(() => {
    const el = scroller.current;
    const { groups, boxes, activeChatId } = initial.current;
    const g = groups.findIndex(({ items }) => items.some((chat) => chat.id === activeChatId));
    if (!el || g < 0) return;
    const row = groups[g].items.findIndex((chat) => chat.id === activeChatId);
    const top = (nav.current?.offsetTop ?? 0) + boxes[g].top + GROUP_HEADER_HEIGHT + row * ROW_PITCH;
    if (top < el.scrollTop || top + ROW_HEIGHT > el.scrollTop + el.clientHeight) {
      el.scrollTo({ top: top - el.clientHeight / 2 });
    }
  }, [scroller]);

  return (
    <nav
      ref={nav}
      aria-label="Riwayat chat"
      className="relative"
      style={{ height }}
      onFocus={(e) => {
        // Fokus di menu ⋯ (portal) tidak punya baris; baris sebelumnya tetap dipertahankan.
        const id = e.target.closest<HTMLElement>("[data-chat]")?.dataset.chat;
        if (id) setFocusedId(id);
      }}
    >
      {groups.map(({ group, items }, g) => {
        const range = visibleRange({ ...view, groupTop: boxes[g].top, count: items.length });
        const keep = focusedId ? items.findIndex((chat) => chat.id === focusedId) : -1;
        return (
          <GroupSection key={group} title={group} style={boxes[g]}>
            <ul>
              {renderedIndexes(range, keep).map((i) => (
                <ChatItem
                  key={items[i].id}
                  chat={items[i]}
                  position={i + 1}
                  setSize={items.length}
                  style={{ position: "absolute", insetInline: 0, top: GROUP_HEADER_HEIGHT + i * ROW_PITCH }}
                />
              ))}
            </ul>
          </GroupSection>
        );
      })}
    </nav>
  );
}

function ChatItem({ chat, position, setSize, style }: {
  chat: Chat;
  position?: number;
  setSize?: number;
  style?: CSSProperties;
}) {
  const router = useRouter();
  const closeSidebar = useUI((s) => s.setSidebarDrawerOpen);
  const flushSettings = useUI((s) => s.flushSettings);
  const active = useUI((s) => s.activeChatId === chat.id);
  const renameChat = useUI((s) => s.renameChat);
  const [editing, setEditing] = useState(false);
  const catalog = useUI((s) => s.catalog);
  const model = findModel(chat.providerId, chat.modelId, catalog).model;
  const row = { "data-chat": chat.id, "aria-posinset": position, "aria-setsize": setSize, style: { height: ROW_HEIGHT, ...style } };

  if (editing) {
    return (
      <li {...row} className="flex items-center px-1">
        <input
          autoFocus
          aria-label="Nama chat"
          defaultValue={chat.title}
          className="h-[34px] w-full rounded-item border border-border-input bg-bg px-2 text-item text-text outline-none focus:border-accent max-sm:h-11"
          onBlur={(e) => {
            const v = e.currentTarget.value.trim();
            if (v) renameChat(chat.id, v);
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
      </li>
    );
  }

  return (
    <li
      {...row}
      className={`group relative flex items-center rounded-item ${active ? "bg-selected" : "hover:bg-hover"}`}
    >
      <Link href={`/chat/${chat.id}`} prefetch={false} onNavigate={(event) => {
        event.preventDefault();
        closeSidebar(false);
        if (!active) void flushSettings().then(() => router.push(`/chat/${chat.id}`));
      }}
        aria-current={active ? "page" : undefined}
        className="flex h-full min-w-0 flex-1 flex-col justify-center rounded-item pr-11 pl-3 text-left max-sm:pr-13"
      >
        <span className="truncate text-item text-text">{chat.title}</span>
        <span className={`truncate text-caption ${active ? "text-segment-off" : "text-secondary group-hover:text-segment-off"}`}>
          {model?.name ?? chat.modelId}
        </span>
      </Link>
      <ChatItemMenu chat={chat} onRename={() => setEditing(true)} />
    </li>
  );
}
