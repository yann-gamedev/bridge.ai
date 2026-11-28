"use client";

import { focusComposer } from "@/lib/focus";
import { useUI } from "@/stores/ui";

const examples = [
  "Jelaskan konsep ini dengan contoh sederhana",
  "Ringkas teks berikut jadi 5 poin",
  "Tinjau kode ini dan cari bug",
  "Bantu tulis email yang sopan",
];

export function NewChat() {
  const setDraft = useUI((s) => s.setDraft);
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-8 text-center">
      <h2 className="text-title">Mau bahas apa?</h2>
      <ul aria-label="Contoh pertanyaan" className="flex max-w-[520px] flex-wrap justify-center gap-2">
        {examples.map((example) => (
          <li key={example}>
            <button
              type="button"
              onClick={(e) => {
                setDraft(example);
                focusComposer(e.currentTarget);
              }}
              className="min-h-[34px] rounded-pill border border-separator px-3 text-item text-text hover:bg-hover max-sm:min-h-11"
            >
              {example}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
