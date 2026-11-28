# PLAN.md — Rencana implementasi Bridge

Acuan: `PRD.md` (§6–§12) dan `DESIGN.md`. Tiap milestone selesai bila `pnpm lint`, `pnpm typecheck`, dan `pnpm test` hijau.

## Versi paket (npm, dicek 2026-11-28)
`next@16.4.6` · `ai@7.0.184` · `@ai-sdk/openai-compatible@3.0.96` · `tailwindcss@4.3.5` · `drizzle-orm@0.45.4` · `better-sqlite3@13.2.0`. Runtime: Node 24.15, pnpm 9.15.

## Provider & model (dicek 2026-11-28)

| Provider | Base URL | ID model | Kapabilitas | Multiplier |
|---|---|---|---|---|
| TokenFlow | `https://api.tokenflow.id/v1` | `deepseek-v4.1-flash-1017-mod` | Text, Vision | 3.5× |

- Format OpenAI-compatible (`/v1/chat/completions`, `stream: true`, SSE). Auth `Authorization: Bearer sk-tf-…`.
- **Kuota, bukan USD.** TokenFlow menjual paket token (masa aktif 28 hari, sisa terbawa saat top-up). Token terpotong = (input + output) × multiplier.
- Panjang konteks tidak dipublikasikan TokenFlow. `contextWindow` dibiarkan `null`; progress konteks di inspector disembunyikan sampai angkanya diketahui.
- Model yang tersedia bisa berubah. Tombol **Tes** memanggil `GET /v1/models` (gratis) lalu memastikan model ada di daftar.
- Error mengikuti `{"error": {"code", "message"}}`: 401, 413 (body > 2 MiB), 422, 429 (+`Retry-After`), 502 (jangan retry otomatis), 503.

Sumber:
- https://tokenflow.id/docs
- https://tokenflow.id/api/model-catalog (id, grade, capabilities, multiplier)
- https://ai-sdk.dev/providers/openai-compatible-providers (`includeUsage: true` wajib agar usage keluar saat streaming)

### Penyesuaian PRD
| PRD | Jadi |
|---|---|
| §8 provider `@ai-sdk/anthropic/openai/google` | `@ai-sdk/openai-compatible` saja |
| §6.3 biaya USD dari harga per 1M token | Kuota token = (input + output) × multiplier. Kolom `cost_usd` diganti `billed_tokens` |
| §6.5 kredit awal (USD) | Kuota awal (token) + tanggal mulai + kedaluwarsa (default mulai + 28 hari) |
| §9 `credits.initial_usd` | `credits.initial_tokens` |
| Header: segmented control provider | Tetap dibuat (dari `config/models.ts`), tampil satu segmen |
| Judul otomatis via model termurah | Potong 6 kata pertama (hemat kuota). Opsi pakai model bisa ditambah nanti |

---

## M1 — Fondasi (layout statis, token, komponen)
Scaffold Next.js, token DESIGN.md menjadi CSS variables dan `@theme` Tailwind, layout tiga kolom dengan data dummy.

File:
- `package.json`, `pnpm-lock.yaml`, `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`, `eslint.config.mjs`, `.env.example`
- `app/layout.tsx` (Inter + JetBrains Mono via `next/font`), `app/page.tsx`, `app/globals.css` (semua token + focus ring + reduced-motion)
- `components/sidebar/Sidebar.tsx`, `components/sidebar/ChatList.tsx`
- `components/header/Header.tsx`, `components/header/ProviderSegmented.tsx`
- `components/thread/Thread.tsx`, `components/thread/MessageUser.tsx`, `components/thread/MessageAssistant.tsx`
- `components/composer/Composer.tsx`
- `components/inspector/Inspector.tsx`
- `components/ui/{Button,Tooltip,Dialog,Slider,Dropdown}.tsx` (pembungkus Radix)
- `stores/ui.ts` (inspector open, sidebar drawer)

## M2 — Chat jalan (streaming, stop)
`useChat` di klien, `streamText` di server dengan `abortSignal`, tombol Stop memanggil `stop()`.

File:
- `config/models.ts` (TokenFlow + `deepseek-v4.1-flash-1017-mod`, multiplier, vision, sumber, tanggal cek)
- `lib/server/env.ts` (`server-only`; scan `CUSTOM_<NAMA>_API_KEY`/`_BASE_URL`, last4)
- `lib/server/providers.ts` (`server-only`; `createOpenAICompatible({ includeUsage: true })`)
- `app/api/chat/route.ts`
- `components/thread/Markdown.tsx` (react-markdown + remark-gfm), `components/thread/CodeBlock.tsx` (Shiki + Salin)
- `components/thread/StreamingCaret.tsx`
- Ubah: `Composer.tsx` (Enter/Shift+Enter, Stop), `Thread.tsx` (`aria-live="polite"`)

## M3 — Persistensi
Riwayat di SQLite; pesan asisten menyimpan provider, model, token, latency. Judul otomatis.

File:
- `lib/db/schema.ts` (chats, messages, credits — PRD §9 dengan penyesuaian di atas)
- `lib/server/db.ts` (koneksi `data/bridge.db`, WAL, migrasi saat start)
- `drizzle.config.ts`, `drizzle/0000_init.sql`
- `app/api/chats/route.ts`, `app/api/chats/[id]/route.ts`, `app/api/chats/[id]/messages/route.ts`
- `lib/title.ts` (6 kata pertama)
- `lib/dates.ts` (grup Hari ini / Kemarin / 7 hari / Lebih lama)
- `app/chat/[id]/page.tsx`
- `components/header/ModelMenu.tsx` (`role="radiogroup"`, `aria-checked`)
- `components/sidebar/ChatItemMenu.tsx` (Ganti nama, Pin, Hapus)
- Ubah: `app/api/chat/route.ts` (simpan pesan di `onFinish`)

## M4 — Key & kuota
Status key (Tidak ada / Valid / Ditolak), tombol **Tes** (`GET /v1/models`), pelacak kuota.

File:
- `app/api/providers/route.ts`, `app/api/providers/[id]/test/route.ts`
- `app/api/credits/route.ts`, `app/api/credits/[provider]/route.ts` (validasi: bilangan bulat ≥ 0, tanggal ISO)
- `lib/credits.ts` (sisa = awal − billed_tokens sejak tanggal mulai; warning < 20% atau < 7 hari)
- `components/keys/KeysModal.tsx`, `components/keys/ProviderRow.tsx`, `components/keys/CreditFields.tsx`
- `components/sidebar/SidebarFooter.tsx` (badge key aktif, baris peringatan kuota)

## M5 — Pemakaian & inspector
Parameter, system prompt (+ preset), pemakaian.

File:
- `lib/usage.ts` (billed = (in + out) × multiplier; format `1,2M tok`)
- `app/api/usage/route.ts` (`?month=YYYY-MM`)
- `components/inspector/ModelCard.tsx`, `ParamsSection.tsx`, `SystemPromptSection.tsx`, `UsageSection.tsx`
- `components/header/ChatUsage.tsx`, meta pesan di `MessageAssistant.tsx`
- Preset system prompt (US-13, P2) ditunda; tabel `presets` tidak dibuat dulu.

## M6 — Polish
Shortcut, empty state, error state, responsif, dark mode, edit pesan, lampiran gambar.

File:
- `components/ShortcutHandler.tsx` (⌘K, ⌘N, ⌘., ⌘1–9, Esc, ↑)
- `components/empty/NoKeys.tsx` (contoh `CUSTOM_TOKENFLOW_*`), `components/empty/NewChat.tsx`
- `components/thread/ErrorCard.tsx` + `lib/errors.ts` (petakan kode TokenFlow ke pesan Indonesia; 502 tanpa retry otomatis)
- Edit pesan user di `MessageUser.tsx`; "Ulangi" (model sama, karena cuma satu model)
- `components/composer/Attachments.tsx` (gambar, total body ≤ 2 MiB)
- `lib/export.ts` (Markdown)
- Ubah: `globals.css` (blok `.dark` + `prefers-color-scheme`), drawer per breakpoint

## M7 — Uji & skrip jalan lokal
File:
- `vitest.config.ts`, `tests/usage.test.ts`, `tests/credits.test.ts`, `tests/dates.test.ts`, `tests/env.test.ts` (last4, key tidak bocor)
- `playwright.config.ts` (webServer `pnpm start:local`, `BRIDGE_MOCK=1` pakai `MockLanguageModel` dari `ai/test`)
- `e2e/chat.spec.ts` (kirim, stream, stop, riwayat), `e2e/keys.spec.ts`
- `scripts/scan-bundle.mjs` (pindai `.next/static` untuk pola `sk-tf-` dan nilai env asli)
- `package.json` scripts: `start:local`, `test`, `test:e2e`, `scan:keys`
- `README.md`

## Keputusan (disetujui 2026-11-28)
1. Tailwind v4 (`@theme` di CSS, tanpa `tailwind.config`).
2. Satuan pemakaian = token TokenFlow (× multiplier), bukan USD.
3. Preset system prompt (US-13) dan `app/api/presets` ditunda.
4. E2E memakai model mock agar tes tidak memotong kuota.
