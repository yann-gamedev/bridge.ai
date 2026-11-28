"use client";

import { FileText, Pencil } from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { IconButton } from "@/components/ui/IconButton";
import { useAutoGrow } from "@/hooks/useAutoGrow";
import { messageText, type BridgeUIMessage } from "@/lib/chat";
import { focusComposer } from "@/lib/focus";
import { useUI } from "@/stores/ui";
import { useBridgeChat } from "./ChatProvider";

export function UserMessage({ message }: { message: BridgeUIMessage }) {
  const { busy } = useBridgeChat();
  const editing = useUI((s) => s.editingMessageId === message.id);
  const setEditingMessageId = useUI((s) => s.setEditingMessageId);
  const content = messageText(message);
  const files = message.parts.filter((part) => part.type === "file");

  if (editing) {
    return (
      <li className="flex justify-end">
        <EditForm message={message} content={content} />
      </li>
    );
  }

  return (
    <li className="group flex animate-message-in items-start justify-end gap-1.5">
      <IconButton
        label="Edit pesan"
        size="sm"
        disabled={busy}
        onClick={() => setEditingMessageId(message.id)}
        className={`mt-1 opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 focus-visible:opacity-100 max-lg:opacity-100 ${busy ? "invisible" : ""}`}
      >
        <Pencil size={14} strokeWidth={1.8} aria-hidden />
      </IconButton>
      <div className="max-w-[72%] min-w-0 rounded-tl-bubble rounded-tr-bubble rounded-br-bubble-tail rounded-bl-bubble bg-bubble px-4 py-2.5 text-body-user wrap-break-word whitespace-pre-wrap text-on-accent">
        <span className="sr-only">Anda: </span>
        {content}
        {files.length > 0 && (
          <ul aria-label="Lampiran" className={`flex flex-wrap gap-1.5 ${content ? "mt-1.5" : ""}`}>
            {files.map((file, i) => {
              const image = file.mediaType.startsWith("image/");
              const name = file.filename ?? (image ? "gambar" : "PDF");
              return (
                <li key={i} className="flex max-w-full items-center gap-1 text-meta">
                  {image ? (
                    <Image
                      unoptimized
                      src={file.url}
                      alt={`Lampiran gambar ${name}`}
                      width={160}
                      height={120}
                      className="max-h-[120px] w-auto max-w-40 rounded-card object-contain"
                    />
                  ) : (
                    <>
                      <FileText size={14} strokeWidth={1.8} aria-hidden className="shrink-0" />
                      <span className="max-w-40 truncate">{name}</span>
                    </>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </li>
  );
}

function EditForm({ message, content }: { message: BridgeUIMessage; content: string }) {
  const { busy, confirmQuota, editMessage } = useBridgeChat();
  const providerId = useUI((s) => s.providerId);
  const setEditingMessageId = useUI((s) => s.setEditingMessageId);
  const [text, setText] = useState(content);
  const [error, setError] = useState("");
  const textarea = useRef<HTMLTextAreaElement>(null);
  const files = message.parts.filter((part) => part.type === "file");
  const canSave = !busy && (text.trim().length > 0 || files.length > 0);
  useAutoGrow(textarea, text);

  useEffect(() => {
    const el = textarea.current;
    if (!el) return;
    el.focus();
    el.setSelectionRange(el.value.length, el.value.length);
    // Composer mengambang menutupi tepi bawah thread.
    el.scrollIntoView({ block: "center" });
  }, []);

  function close() {
    const el = textarea.current;
    focusComposer(el);
    setEditingMessageId(null);
  }

  function save(event?: FormEvent) {
    event?.preventDefault();
    if (!canSave) return;
    const el = textarea.current;
    setError("");
    confirmQuota(providerId, () => {
      focusComposer(el);
      editMessage(message.id, text.trim()).catch(() => setError("Perubahan pesan gagal disimpan. Coba lagi."));
    });
  }

  return (
    <form
      aria-label="Edit pesan"
      onSubmit={save}
      className="w-full rounded-card border border-border-input bg-bg p-3 has-[textarea:focus-visible]:border-accent"
    >
      <textarea
        ref={textarea}
        aria-label="Isi pesan"
        aria-describedby={`edit-hint-${message.id}`}
        rows={1}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing) return;
          if (e.key === "Enter" && !e.shiftKey) save(e);
          if (e.key === "Escape") {
            e.preventDefault();
            close();
          }
        }}
        className="block w-full resize-none bg-transparent text-body-user text-text outline-none"
      />
      {files.length > 0 && (
        <p className="mt-1 text-caption text-secondary">{files.length} lampiran tetap disertakan.</p>
      )}
      {error && <p role="alert" className="mt-1 text-meta text-danger">{error}</p>}
      <div className="mt-2 flex flex-wrap items-center justify-end gap-2">
        <p id={`edit-hint-${message.id}`} className="mr-auto text-caption text-secondary">
          Pesan setelahnya akan dihapus.
        </p>
        <button type="button" onClick={close} className="min-h-[34px] rounded-btn px-3 text-item text-text hover:bg-hover max-sm:min-h-11">
          Batal
        </button>
        <button type="submit" disabled={!canSave} className="min-h-[34px] rounded-btn bg-text px-3 text-item text-bg disabled:opacity-30 max-sm:min-h-11">
          Simpan &amp; kirim ulang
        </button>
      </div>
    </form>
  );
}
