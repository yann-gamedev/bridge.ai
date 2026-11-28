"use client";

import type { FileUIPart } from "ai";
import { ArrowUp, FileText, ImageIcon, Plus, ScrollText, Square, X } from "lucide-react";
import { useRef, useState } from "react";
import { IconButton } from "@/components/ui/IconButton";
import { useAutoGrow } from "@/hooks/useAutoGrow";
import { isWide } from "@/hooks/useMediaQuery";
import { useBridgeChat } from "@/components/thread/ChatProvider";
import { findModel } from "@/config/models";
import { ATTACHMENT_ACCEPT, bodySizeError, checkFiles, readAttachment, requestBytes } from "@/lib/attachments";
import type { BridgeUIMessage } from "@/lib/chat";
import { useUI, useUIStore } from "@/stores/ui";

function userParts(files: FileUIPart[], text: string): BridgeUIMessage["parts"] {
  return [...files, ...(text ? [{ type: "text" as const, text }] : [])];
}

export function Composer() {
  const draft = useUI((s) => s.draft);
  const setDraft = useUI((s) => s.setDraft);
  const providerId = useUI((s) => s.providerId);
  const modelId = useUI((s) => s.modelId);
  const systemPromptActive = useUI((s) => s.systemPrompt.trim().length > 0);
  const store = useUIStore();
  const { openInspector, setEditingMessageId } = store.getState();
  const catalog = useUI((s) => s.catalog);
  const { messages, sendMessage, stop, busy, confirmQuota } = useBridgeChat();
  const [files, setFiles] = useState<FileUIPart[]>([]);
  const [reading, setReading] = useState(false);
  const [error, setError] = useState("");
  const textarea = useRef<HTMLTextAreaElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const { provider, model } = findModel(providerId, modelId, catalog);
  const canSend = !busy && !reading && (draft.trim().length > 0 || files.length > 0);
  useAutoGrow(textarea, draft);

  /** Ukuran body bila `parts` dikirim sekarang bersama riwayat chat. */
  function bodyBytes(parts: BridgeUIMessage["parts"]) {
    return requestBytes([...messages, { role: "user", parts }], store.getState().systemPrompt);
  }

  async function attach(picked: File[]) {
    const { accepted, error } = checkFiles(picked, bodyBytes(userParts(files, draft.trim())));
    setError(error ?? "");
    if (!accepted.length) return;
    setReading(true);
    const results = await Promise.allSettled(accepted.map(readAttachment));
    const read = results.flatMap((r) => r.status === "fulfilled" ? [r.value] : []);
    setFiles((list) => [...list, ...read]);
    if (read.length < results.length) setError("Sebagian file gagal dibaca. Coba lampirkan lagi.");
    setReading(false);
    textarea.current?.focus();
  }

  function send() {
    if (!canSend) return;
    if (files.length > 0 && !model?.vision) {
      setError("Model ini tidak menerima gambar atau PDF. Hapus lampiran atau pilih model lain.");
      return;
    }
    const parts = userParts(files, draft.trim());
    const sizeError = bodySizeError(bodyBytes(parts));
    setError(sizeError ?? "");
    if (sizeError) return;

    confirmQuota(providerId, () => {
      setEditingMessageId(null);
      void sendMessage({ role: "user", parts }, { body: { providerId, modelId } });
      setDraft("");
      setFiles([]);
      textarea.current?.focus();
    });
  }

  function openSystemPrompt() {
    const wide = isWide();
    openInspector(wide);
    // Tunggu inspector/drawer ter-render, lalu fokus ke textarea system prompt.
    requestAnimationFrame(() =>
      setTimeout(() => {
        const root = wide ? textarea.current?.closest("main")?.parentElement : document;
        root?.querySelector<HTMLElement>(wide ? "#system-prompt" : "#drawer-system-prompt")?.focus();
      }, 50),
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
        className="rounded-composer border border-border-input bg-bg px-4 pt-3 pb-2.5 shadow-composer has-[textarea:focus-visible]:border-accent"
      >
        {files.length > 0 && (
          <ul aria-label="Lampiran" className="mb-2 flex flex-wrap gap-1.5">
            {files.map((f, i) => {
              const Icon = f.mediaType.startsWith("image/") ? ImageIcon : FileText;
              return (
                <li
                  key={`${f.filename}-${i}`}
                  className="flex min-h-[34px] items-center gap-1.5 rounded-pill bg-fill-tertiary pl-2.5 text-meta text-text"
                >
                  <Icon size={13} strokeWidth={1.8} aria-hidden className="text-segment-off" />
                  <span className="max-w-40 truncate">{f.filename}</span>
                  <button
                    type="button"
                    aria-label={`Hapus lampiran ${f.filename}`}
                    onClick={() => {
                      setFiles((list) => list.filter((_, j) => j !== i));
                      setError("");
                      textarea.current?.focus();
                    }}
                    className="inline-flex size-[34px] items-center justify-center rounded-round text-segment-off hover:bg-hover hover:text-text max-sm:size-11"
                  >
                    <X size={12} strokeWidth={2} aria-hidden />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        {error && <p role="alert" className="mb-2 text-meta text-danger">{error}</p>}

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
            if (e.nativeEvent.isComposing) return;
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              if (!e.repeat) send();
            }
            const modified = e.shiftKey || e.altKey || e.ctrlKey || e.metaKey;
            if (e.key === "ArrowUp" && !modified && !draft && !files.length && !busy) {
              const lastUser = messages.findLast((m) => m.role === "user");
              if (!lastUser) return;
              e.preventDefault();
              setEditingMessageId(lastUser.id);
            }
          }}
          placeholder={`Tanya apa saja ke ${model?.name ?? "model"}…`}
          className="block w-full resize-none bg-transparent text-body-user text-text outline-none placeholder:text-secondary"
        />

        <div className="mt-2 flex items-center gap-1.5">
          <input
            ref={fileInput}
            type="file"
            accept={ATTACHMENT_ACCEPT}
            aria-label="Pilih gambar atau PDF"
            multiple
            hidden
            onChange={(e) => {
              const picked = Array.from(e.target.files ?? []);
              e.target.value = "";
              void attach(picked);
            }}
          />
          <IconButton
            label={model?.vision ? "Lampirkan gambar atau PDF" : "Model ini tidak menerima gambar atau PDF"}
            disabled={!model?.vision || reading}
            onClick={() => fileInput.current?.click()}
            className="-ml-2"
          >
            <Plus size={18} strokeWidth={1.8} aria-hidden />
          </IconButton>
          <button
            type="button"
            onClick={openSystemPrompt}
            className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-pill px-2.5 text-meta font-medium max-sm:min-h-11 ${
              systemPromptActive
                ? "bg-accent/10 text-link"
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
