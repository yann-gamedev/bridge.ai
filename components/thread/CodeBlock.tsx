"use client";

import { Check, Copy } from "lucide-react";
import { useCopy } from "@/hooks/useCopy";

/** Blok kode: header bahasa + tombol Salin (DESIGN.md §4 Pesan). Syntax highlight menyusul (Shiki, M2). */
export function CodeBlock({ code, language }: { code: string; language?: string }) {
  const { copied, copy } = useCopy();

  return (
    <figure className="my-3 overflow-hidden rounded-card border border-separator bg-sidebar">
      <figcaption className="flex h-9 items-center justify-between border-b border-separator px-3">
        <span className="font-mono text-caption text-secondary">{language ?? "teks"}</span>
        <button
          type="button"
          onClick={() => copy(code)}
          className="inline-flex min-h-7 items-center gap-1 rounded-btn px-1.5 text-meta font-medium text-link hover:bg-hover"
        >
          {copied ? (
            <Check size={13} strokeWidth={2} aria-hidden />
          ) : (
            <Copy size={13} strokeWidth={2} aria-hidden />
          )}
          <span aria-live="polite">{copied ? "Disalin" : "Salin"}</span>
          <span className="sr-only"> kode {language}</span>
        </button>
      </figcaption>
      <pre className="overflow-x-auto px-4 py-3 text-code text-text">
        <code>{code}</code>
      </pre>
    </figure>
  );
}
