"use client";

import { ImageIcon, Pencil } from "lucide-react";
import { IconButton } from "@/components/ui/IconButton";

export function UserMessage({ content, files = [] }: { content: string; files?: string[] }) {
  return (
    <li className="group flex animate-message-in items-start justify-end gap-1.5">
      <IconButton
        label="Edit pesan"
        size="sm"
        className="mt-1.5 opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 focus-visible:opacity-100 max-lg:opacity-100"
      >
        <Pencil size={14} strokeWidth={1.8} aria-hidden />
      </IconButton>
      <div className="max-w-[72%] rounded-tl-bubble rounded-tr-bubble rounded-br-bubble-tail rounded-bl-bubble bg-accent px-4 py-2.5 text-body-user whitespace-pre-wrap text-on-accent">
        <span className="sr-only">Anda: </span>
        {content}
        {files.length > 0 && (
          <ul aria-label="Lampiran" className="mt-1.5 flex flex-wrap gap-1.5">
            {files.map((name, i) => (
              <li key={`${name}-${i}`} className="flex items-center gap-1 text-meta">
                <ImageIcon size={13} strokeWidth={1.8} aria-hidden />
                <span className="max-w-40 truncate">{name}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </li>
  );
}
