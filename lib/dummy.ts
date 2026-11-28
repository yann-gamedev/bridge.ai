// Data dummy untuk layout M1 (tanpa DB). Provider & model dari config/models.ts; chat & pesan diganti SQLite (M3).

import { defaultModel, defaultProvider } from "@/config/models";
import type { BridgeUIMessage } from "@/lib/chat";

export type Chat = {
  id: string;
  title: string;
  providerId: string;
  modelId: string;
  updatedAt: string;
  pinned?: boolean;
};

/** "Sekarang" tetap supaya render server dan klien sama; data ini dummy. */
export const DUMMY_NOW = new Date(2026, 10, 29, 10, 0);

const at = (daysAgo: number, hour: number) =>
  new Date(2026, 10, 29 - daysAgo, hour, 0).toISOString();

const P = defaultProvider.id;
const M = defaultModel.id;

const user = (id: string, text: string): BridgeUIMessage => ({
  id,
  role: "user",
  parts: [{ type: "text", text }],
});

const assistant = (
  id: string,
  text: string,
  usage: { inputTokens: number; outputTokens: number; latencyMs: number },
): BridgeUIMessage => ({
  id,
  role: "assistant",
  parts: [{ type: "text", text }],
  metadata: { providerId: P, modelId: M, ...usage },
});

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

export const messagesByChat: Record<string, BridgeUIMessage[]> = {
  c1: [
    user("m1", "Gimana cara bikin debounce untuk input pencarian di React tanpa library tambahan?"),
    assistant("m2", debounceAnswer, { inputTokens: 38, outputTokens: 374, latencyMs: 1820 }),
    user("m3", "Kalau delay-nya mau bisa diubah dari props, aman?"),
    assistant(
      "m4",
      "Aman. `delay` sudah ada di dependency array, jadi timer lama dibersihkan dan efek berjalan ulang setiap nilainya berubah. Pastikan saja nilainya angka yang stabil, bukan hasil hitungan baru di setiap render.",
      { inputTokens: 452, outputTokens: 61, latencyMs: 940 },
    ),
  ],
};

/** Total pemakaian bulan ini (dummy). */
export const monthUsage = { inputTokens: 412_300, outputTokens: 818_900, multiplier: defaultModel.multiplier };

/** Kuota TokenFlow (dummy) untuk footer sidebar. */
export const quota = { remainingTokens: 2_140_000, daysLeft: 5 };

export const profile = { name: "Pengguna lokal", initials: "PL" };
