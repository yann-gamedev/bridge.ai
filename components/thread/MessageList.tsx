"use client";

import { NoKeys } from "@/components/empty/NoKeys";
import { messageText } from "@/lib/chat";
import { useUI } from "@/stores/ui";
import { AssistantMessage } from "./AssistantMessage";
import { useBridgeChat } from "./ChatProvider";
import { ErrorCard } from "./ErrorCard";
import { StreamingCaret } from "./StreamingCaret";
import { UserMessage } from "./UserMessage";

const examples = [
  "Jelaskan konsep ini dengan contoh sederhana",
  "Ringkas teks berikut jadi 5 poin",
  "Tinjau kode ini dan cari bug",
  "Bantu tulis email yang sopan",
];

export function MessageList() {
  const { messages, status, error, busy, regenerate, setMessages, clearError, confirmQuota } = useBridgeChat();
  const setDraft = useUI((s) => s.setDraft);
  const providerId = useUI((s) => s.providerId);
  const modelId = useUI((s) => s.modelId);

  const noKeys = useUI((s) => Object.values(s.keys).every((key) => key.status === "missing"));
  if (!messages.length && noKeys) return <NoKeys />;

  const last = messages.at(-1);
  const streamingId = status === "streaming" && last?.role === "assistant" ? last.id : null;
  // Menunggu token pertama: belum ada pesan asisten baru.
  const waiting = busy && last?.role === "user";

  async function retry(messageId?: string, selection?: { providerId: string; modelId: string }) {
    clearError();
    if (!messageId) {
      await regenerate({ body: selection });
      return;
    }

    const index = messages.findIndex((message) => message.id === messageId);
    const original = messages[index];
    const tail = messages.slice(index + 1);
    await regenerate({ messageId, body: selection });
    setMessages((list) => [
      ...list,
      ...(list.some((message) => message.id === messageId) ? [] : [original]),
      ...tail,
    ]);
  }

  if (!messages.length) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-8 text-center">
        <h2 className="text-title">Mau bahas apa?</h2>
        <ul className="flex max-w-[520px] flex-wrap justify-center gap-2">
          {examples.map((e) => (
            <li key={e}>
              <button
                type="button"
                onClick={() => setDraft(e)}
                className="min-h-[34px] rounded-pill border border-separator px-3 text-item text-text hover:bg-hover"
              >
                {e}
              </button>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <section aria-label="Percakapan" className="mx-auto w-full max-w-[var(--thread-max-w)] px-6 pt-8 pb-6 max-sm:px-4">
      <ol role="log" aria-live="polite" aria-relevant="additions text" className="flex flex-col gap-7">
        {messages.map((m) =>
          m.role === "user" ? (
            <UserMessage
              key={m.id}
              content={messageText(m)}
              files={m.parts.flatMap((p) => (p.type === "file" ? [p.filename ?? "gambar"] : []))}
            />
          ) : m.role === "assistant" ? (
            <AssistantMessage
              key={m.id}
              message={m}
              fallbackProviderId={providerId}
              fallbackModelId={modelId}
              streaming={m.id === streamingId}
              onRegenerate={busy ? undefined : (providerId, modelId) =>
                confirmQuota(providerId, () => void retry(m.id, { providerId, modelId }))}
            />
          ) : null,
        )}
        {waiting && (
          <li className="flex gap-3" aria-label="Menunggu balasan">
            <span aria-hidden className="inline-flex size-7 shrink-0 rounded-round bg-fill-tertiary" />
            <div className="pt-1 text-body">
              <StreamingCaret />
            </div>
          </li>
        )}
      </ol>
      <p role="status" className="sr-only">
        {busy ? "Model sedang menulis balasan. Tekan Escape untuk berhenti." : ""}
      </p>
      {error && status === "error" && (
        <div className="mt-6">
          <ErrorCard error={error} providerId={providerId} onRetry={() => confirmQuota(providerId, () => void retry(last?.role === "assistant" ? last.id : undefined, { providerId, modelId }))} disabled={busy} />
        </div>
      )}
    </section>
  );
}
