"use client";

import { Check, Copy } from "lucide-react";
import { useEffect, useState } from "react";
import { useCopy } from "@/hooks/useCopy";
import { highlight, type HighlightedLine } from "@/lib/highlight";

/** Bitflag fontStyle Shiki. */
const ITALIC = 1;
const BOLD = 2;

/**
 * Blok kode: header bahasa + tombol Salin (DESIGN.md §4 Pesan), syntax highlight
 * Shiki dengan tema terang kalem dari token `--shiki-*` (app/globals.css).
 * Teks polos dirender dulu; token menyusul setelah grammar termuat.
 */
export function CodeBlock({ code, language }: { code: string; language?: string }) {
  const { copied, copy } = useCopy();
  const [result, setResult] = useState<{ code: string; language?: string; lines: HighlightedLine[] } | null>(null);

  useEffect(() => {
    let cancelled = false;
    highlight(code, language)
      .then((lines) => {
        if (!cancelled && lines) setResult({ code, language, lines });
      })
      .catch(() => {
        // Gagal highlight: tetap tampil teks polos.
      });
    return () => {
      cancelled = true;
    };
  }, [code, language]);

  const lines = result && result.code === code && result.language === language ? result.lines : null;

  return (
    <figure className="my-3 overflow-hidden rounded-card border border-separator bg-sidebar">
      <figcaption className="flex min-h-9 items-center justify-between border-b border-separator pr-1.5 pl-3">
        <span className="font-mono text-caption text-secondary">{language ?? "teks"}</span>
        <button
          type="button"
          onClick={() => copy(code)}
          className="inline-flex min-h-[34px] items-center gap-1 rounded-btn px-1.5 max-sm:min-h-11 text-meta font-medium text-link hover:bg-hover"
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
      {/* Bisa difokus supaya kode panjang dapat digulir lewat keyboard. */}
      <pre role="group" aria-label={`Kode ${language ?? "teks"}`} tabIndex={0} className="overflow-x-auto px-4 py-3 text-code text-text">
        <code>
          {lines
            ? lines.map((line, i) => (
                <span key={i}>
                  {line.map((t, j) => (
                    <span
                      key={j}
                      style={{
                        color: t.color,
                        fontStyle: t.fontStyle && t.fontStyle & ITALIC ? "italic" : undefined,
                        fontWeight: t.fontStyle && t.fontStyle & BOLD ? 600 : undefined,
                      }}
                    >
                      {t.content}
                    </span>
                  ))}
                  {i < lines.length - 1 ? "\n" : null}
                </span>
              ))
            : code}
        </code>
      </pre>
    </figure>
  );
}
