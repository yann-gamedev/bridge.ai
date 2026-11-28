// Data dummy untuk layout M1 (tanpa API, tanpa DB). Diganti config/models.ts (M2) dan SQLite (M3).

export type Model = {
  id: string;
  name: string;
  multiplier: number;
  /** null = belum dipublikasikan provider; progress konteks disembunyikan. */
  contextWindow: number | null;
};

export type Provider = {
  id: string;
  name: string;
  keyStatus: "missing" | "valid" | "rejected";
  keyLast4: string | null;
  models: Model[];
};

export type Message =
  | { id: string; role: "user"; content: string }
  | {
      id: string;
      role: "assistant";
      content: string;
      providerId: string;
      modelId: string;
      inputTokens: number;
      outputTokens: number;
      latencyMs: number;
    };

export type AssistantMessage = Extract<Message, { role: "assistant" }>;

export type Chat = {
  id: string;
  title: string;
  providerId: string;
  modelId: string;
  updatedAt: string;
  pinned?: boolean;
};

export const providers: Provider[] = [
  {
    id: "tokenflow",
    name: "TokenFlow",
    keyStatus: "valid",
    keyLast4: "9f2c",
    models: [
      {
        id: "deepseek-v4.1-flash-1017-mod",
        name: "deepseek-v4.1-flash-1017-mod",
        multiplier: 3.5,
        contextWindow: null,
      },
    ],
  },
];

export function findModel(providerId: string, modelId: string) {
  const provider = providers.find((p) => p.id === providerId);
  return { provider, model: provider?.models.find((m) => m.id === modelId) };
}

/** "Sekarang" tetap supaya render server dan klien sama; data ini dummy. */
export const DUMMY_NOW = new Date(2026, 10, 29, 10, 0);

const at = (daysAgo: number, hour: number) =>
  new Date(2026, 10, 29 - daysAgo, hour, 0).toISOString();

const P = "tokenflow";
const M = "deepseek-v4.1-flash-1017-mod";

export const chats: Chat[] = [
  { id: "c1", title: "Debounce di React tanpa library", providerId: P, modelId: M, updatedAt: at(0, 9) },
  { id: "c2", title: "Ringkas notulen rapat produk", providerId: P, modelId: M, updatedAt: at(0, 8) },
  { id: "c3", title: "Query SQLite untuk total per bulan", providerId: P, modelId: M, updatedAt: at(1, 16) },
  { id: "c4", title: "Terjemahkan email ke bahasa Inggris", providerId: P, modelId: M, updatedAt: at(1, 11) },
  { id: "c5", title: "Ide nama untuk aplikasi catatan", providerId: P, modelId: M, updatedAt: at(3, 14) },
  { id: "c6", title: "Perbedaan useMemo dan useCallback", providerId: P, modelId: M, updatedAt: at(5, 10) },
  { id: "c7", title: "Rencana belajar TypeScript 4 minggu", providerId: P, modelId: M, updatedAt: at(6, 20) },
  { id: "c8", title: "Regex validasi nomor telepon Indonesia", providerId: P, modelId: M, updatedAt: at(12, 9) },
  { id: "c9", title: "Draft kebijakan cuti tim", providerId: P, modelId: M, updatedAt: at(20, 15) },
];

const debounceAnswer = [
  "Bisa. Buat hook kecil yang menunda nilai sampai pengguna berhenti mengetik:",
  "",
  "```ts",
  'import { useEffect, useState } from "react";',
  "",
  "export function useDebounced<T>(value: T, delay = 300): T {",
  "  const [debounced, setDebounced] = useState(value);",
  "",
  "  useEffect(() => {",
  "    const id = setTimeout(() => setDebounced(value), delay);",
  "    return () => clearTimeout(id);",
  "  }, [value, delay]);",
  "",
  "  return debounced;",
  "}",
  "```",
  "",
  "Cara pakainya:",
  "",
  "1. Simpan input mentah di `useState`.",
  "2. Turunkan nilainya dengan `useDebounced(query, 300)`.",
  "3. Jalankan pencarian hanya saat nilai hasil debounce berubah.",
  "",
  "| Pendekatan | Kelebihan | Kekurangan |",
  "|---|---|---|",
  "| Hook `useDebounced` | Sederhana, mudah dites | Satu nilai per hook |",
  "| `lodash.debounce` | Banyak opsi | Tambah dependensi |",
  "",
  "Lihat juga [dokumentasi React tentang efek](https://react.dev/learn/synchronizing-with-effects).",
].join("\n");

export const messagesByChat: Record<string, Message[]> = {
  c1: [
    {
      id: "m1",
      role: "user",
      content: "Gimana cara bikin debounce untuk input pencarian di React tanpa library tambahan?",
    },
    {
      id: "m2",
      role: "assistant",
      content: debounceAnswer,
      providerId: P,
      modelId: M,
      inputTokens: 38,
      outputTokens: 374,
      latencyMs: 1820,
    },
    { id: "m3", role: "user", content: "Kalau delay-nya mau bisa diubah dari props, aman?" },
    {
      id: "m4",
      role: "assistant",
      content:
        "Aman. `delay` sudah ada di dependency array, jadi timer lama dibersihkan dan efek berjalan ulang setiap nilainya berubah. Pastikan saja nilainya angka yang stabil, bukan hasil hitungan baru di setiap render.",
      providerId: P,
      modelId: M,
      inputTokens: 452,
      outputTokens: 61,
      latencyMs: 940,
    },
  ],
};

/** Total pemakaian bulan ini (dummy). */
export const monthUsage = { inputTokens: 412_300, outputTokens: 818_900, multiplier: 3.5 };

/** Kuota TokenFlow (dummy) untuk footer sidebar. */
export const quota = { remainingTokens: 2_140_000, daysLeft: 5 };

export const profile = { name: "Pengguna lokal", initials: "PL" };
