"use client";

import { ArrowUp, ImageIcon, Plus, ScrollText, Square, X } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import { IconButton } from "@/components/ui/IconButton";
import { isWide } from "@/hooks/useMediaQuery";
import { useBridgeChat } from "@/components/thread/ChatProvider";
import { findModel } from "@/config/models";
import { useUI, useUIStore } from "@/stores/ui";

const MAX_ROWS = 10;

export function Composer() {
  const draft = useUI((s) => s.draft);
  const setDraft = useUI((s) => s.setDraft);
  const providerId = useUI((s) => s.providerId);
  const modelId = useUI((s) => s.modelId);
  const systemPromptActive = useUI((s) => s.systemPrompt.trim().length > 0);
  const { openInspector } = useUIStore().getState();
  const catalog = useUI((s) => s.catalog);
  const { sendMessage, stop, busy, confirmQuota } = useBridgeChat();
  const [files, setFiles] = useState<File[]>([]);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const { provider, model } = findModel(providerId, modelId, catalog);
  const canSend = !busy && (draft.trim().length > 0 || files.length > 0);

  // Auto-grow 1–10 baris.
  useLayoutEffect(() => {
    const el = textarea.current;
    if (!el) return;
    const lineHeight = parseFloat(getComputedStyle(el).lineHeight);
    const max = lineHeight * MAX_ROWS;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, max)}px`;
    el.style.overflowY = el.scrollHeight > max ? "auto" : "hidden";
  }, [draft]);

  function send() {
    if (!canSend) return;
    const text = draft.trim();
    confirmQuota(providerId, () => {
      const options = { body: { providerId, modelId } };
      if (files.length > 0 && model?.vision) {
        const dt = new DataTransfer();
        files.forEach((f) => dt.items.add(f));
        void sendMessage({ text, files: dt.files }, options);
      } else {
        void sendMessage({ text }, options);
      }
      setDraft("");
      setFiles([]);
      textarea.current?.focus();
    });
  }

  function openSystemPrompt() {
    openInspector(isWide());
    // Tunggu inspector/drawer ter-render, lalu fokus ke textarea system prompt.
    requestAnimationFrame(() =>
      setTimeout(() => document.getElementById("system-prompt")?.focus(), 50),
    );
  }

  return (
    <div className="mx-auto w-full max-w-[var(--thread-max-w)] px-6 pb-3 max-sm:px-3">
      <form
        aria-label="Tulis pesan"
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
        className="rounded-composer border border-border-input bg-bg px-4 pt-3 pb-2.5 shadow-composer"
      >
        {files.length > 0 && (
          <ul aria-label="Lampiran" className="mb-2 flex flex-wrap gap-1.5">
            {files.map((f, i) => (
              <li
                key={`${f.name}-${i}`}
                className="flex h-7 items-center gap-1.5 rounded-pill bg-fill-tertiary pr-1 pl-2.5 text-meta text-text"
              >
                <ImageIcon size={13} strokeWidth={1.8} aria-hidden className="text-secondary" />
                <span className="max-w-40 truncate">{f.name}</span>
                <button
                  type="button"
                  aria-label={`Hapus lampiran ${f.name}`}
                  onClick={() => setFiles((list) => list.filter((_, j) => j !== i))}
                  className="inline-flex size-5 items-center justify-center rounded-round text-secondary hover:bg-hover hover:text-text"
                >
                  <X size={12} strokeWidth={2} aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        )}

        <label htmlFor="composer-input" className="sr-only">
          Pesan
        </label>
        <textarea
          id="composer-input"
          ref={textarea}
          rows={1}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              send();
            }
          }}
          placeholder={`Tanya apa saja ke ${model?.name ?? "model"}…`}
          className="block w-full resize-none bg-transparent text-body-user text-text outline-none placeholder:text-secondary"
        />

        <div className="mt-2 flex items-center gap-1.5">
          <input
            ref={fileInput}
            type="file"
            accept="image/*"
            multiple
            hidden
            onChange={(e) => {
              const picked = Array.from(e.target.files ?? []);
              setFiles((list) => [...list, ...picked]);
              e.target.value = "";
            }}
          />
          <IconButton
            label={model?.vision ? "Lampirkan gambar" : "Model ini tidak menerima gambar"}
            disabled={!model?.vision}
            onClick={() => fileInput.current?.click()}
            className="-ml-2"
          >
            <Plus size={18} strokeWidth={1.8} aria-hidden />
          </IconButton>
          <button
            type="button"
            onClick={openSystemPrompt}
            className={`inline-flex h-7 items-center gap-1.5 rounded-pill px-2.5 text-meta font-medium max-sm:h-11 ${
              systemPromptActive
                ? "bg-accent/10 text-accent"
                : "bg-fill-tertiary text-segment-off hover:text-text"
            }`}
          >
            <ScrollText size={13} strokeWidth={1.8} aria-hidden />
            System prompt
            {systemPromptActive && <span className="sr-only"> (aktif)</span>}
          </button>

          <span className="ml-auto text-caption text-secondary max-md:hidden">
            {busy ? "Esc untuk berhenti" : "↵ kirim · ⇧↵ baris baru"}
          </span>
          {busy ? (
            <button
              type="button"
              aria-label="Stop (Esc)"
              title="Stop (Esc)"
              onClick={() => stop()}
              className="inline-flex size-[34px] items-center justify-center rounded-round bg-text text-bg transition-opacity duration-150 ease-standard max-md:ml-auto max-sm:size-11"
            >
              <Square size={13} strokeWidth={0} fill="currentColor" aria-hidden />
            </button>
          ) : (
            <button
              type="submit"
              aria-label="Kirim"
              disabled={!canSend}
              className="inline-flex size-[34px] items-center justify-center rounded-round bg-text text-bg transition-opacity duration-150 ease-standard disabled:opacity-30 max-md:ml-auto max-sm:size-11"
            >
              <ArrowUp size={18} strokeWidth={2} aria-hidden />
            </button>
          )}
        </div>
      </form>
      <p className="mt-2 text-center text-caption text-secondary">
        Pesan dikirim dari server lokal langsung ke {provider?.name ?? "provider"}. Bridge tidak memakai server
        perantara.
      </p>
    </div>
  );
}
