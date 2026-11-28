"use client";

import { NewChat } from "@/components/empty/NewChat";
import { NoKeys } from "@/components/empty/NoKeys";
import { useUI } from "@/stores/ui";
import { AssistantMessage } from "./AssistantMessage";
import { useBridgeChat } from "./ChatProvider";
import { ErrorCard } from "./ErrorCard";
import { StreamingCaret } from "./StreamingCaret";
import { UserMessage } from "./UserMessage";

export function MessageList() {
  const { messages, status, error, busy, regenerate, setMessages, clearError, confirmQuota } = useBridgeChat();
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

  if (!messages.length) return <NewChat />;

  return (
    <section aria-label="Percakapan" className="mx-auto w-full max-w-[var(--thread-max-w)] px-6 pt-8 pb-6 max-sm:px-4">
      <div role="log" aria-live="polite" aria-relevant="additions text">
      <ol className="flex flex-col gap-7">
        {messages.map((m) =>
          m.role === "user" ? (
            <UserMessage key={m.id} message={m} />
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
      </div>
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
