"use client";

import { useUI } from "@/stores/ui";
import { AssistantMessage } from "./AssistantMessage";
import { UserMessage } from "./UserMessage";

const examples = [
  "Jelaskan konsep ini dengan contoh sederhana",
  "Ringkas teks berikut jadi 5 poin",
  "Tinjau kode ini dan cari bug",
  "Bantu tulis email yang sopan",
];

export function MessageList() {
  const messages = useUI((s) => s.messages[s.activeChatId]);
  const setDraft = useUI((s) => s.setDraft);

  if (!messages?.length) {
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
      <ol role="log" aria-live="polite" aria-relevant="additions" className="flex flex-col gap-7">
        {messages.map((m) =>
          m.role === "user" ? (
            <UserMessage key={m.id} content={m.content} />
          ) : (
            <AssistantMessage key={m.id} message={m} />
          ),
        )}
      </ol>
    </section>
  );
}
