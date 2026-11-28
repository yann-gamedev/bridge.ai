# CLAUDE.md — Bridge

## Ringkasan
1. Bridge adalah web chat lokal (`127.0.0.1`) untuk memakai API key LLM milik sendiri.
2. Provider v1: hanya TokenFlow (kompatibel OpenAI, `https://api.tokenflow.id/v1`) dengan model `deepseek-v4.1-flash-1017-mod`. Config tetap bisa menampung provider lain.
3. Fitur inti: streaming, ganti model di tengah chat, riwayat di SQLite, pencarian `⌘K`.
4. Token dicatat dari respons provider (bukan estimasi); kuota terpakai = (input + output) × multiplier model, tampil per pesan, per chat, per bulan; ada pelacak sisa kuota.
5. Satu pengguna, tanpa login, tanpa deploy online. Spesifikasi: `PRD.md` (fitur) dan `DESIGN.md` (tampilan).

## Stack (PRD §8)
| Bagian | Pilihan |
|---|---|
| Framework | Next.js (App Router) + TypeScript |
| Styling | Tailwind CSS v4, token dari DESIGN.md sebagai CSS variables (`@theme` di `app/globals.css`) |
| Komponen dasar | Radix UI primitives (dialog, dropdown, slider, tooltip) |
| Ikon | lucide-react |
| LLM | Vercel AI SDK (`ai` + `@ai-sdk/openai-compatible`). `@ai-sdk/anthropic`/`openai`/`google` dari PRD ditunda sampai provider itu dipakai |
| Database | SQLite (`better-sqlite3`) via Drizzle ORM, file `data/bridge.db` |
| Markdown | react-markdown + remark-gfm, syntax highlight Shiki |
| State klien | Zustand (UI state), AI SDK `useChat` (thread) |
| Test | Vitest (unit), Playwright (alur utama) |

## Aturan wajib
- **Ikuti token DESIGN.md, jangan hardcode warna di luar token.** Semua warna, radius, bayangan, dan font lewat CSS variable/utility Tailwind yang dipetakan ke token. Tidak ada `#hex`, `rgb()`, atau kelas warna bawaan Tailwind (`bg-blue-500`, dll.) di komponen.
- **API key tidak boleh ada di kode klien.** Key hanya dibaca server dari `process.env` (`.env.local`). Modul yang menyentuh key diberi `import 'server-only'`. Respons API dan log hanya boleh memuat status dan 4 karakter terakhir.
- Browser tidak pernah memanggil API provider langsung; semua lewat route handler `app/api/*`.
- Pakai instance provider (`createOpenAICompatible({ name, baseURL, apiKey, includeUsage: true })`), **bukan** string model `"provider/model"`, karena string itu dirutekan lewat AI Gateway.
- Env: `CUSTOM_TOKENFLOW_API_KEY`, `CUSTOM_TOKENFLOW_BASE_URL` (pola `CUSTOM_<NAMA>_*` dari PRD §6.4).
- ID model, multiplier, dan kapabilitas hanya dari sumber resmi (TokenFlow `/api/model-catalog`, `/v1/models`); ubah di `config/models.ts` beserta URL sumber dan tanggal cek.
- Server hanya bind ke `127.0.0.1` (dev dan produksi).
- `.env.local` dan `data/` masuk `.gitignore`.
- Aksesibilitas mengikuti DESIGN.md §8 (kontrol native, `aria-label` untuk ikon, `aria-live` saat streaming).

## Perintah
```bash
pnpm install
pnpm dev            # next dev -H 127.0.0.1 -p 3000
pnpm build
pnpm start:local    # build + next start -H 127.0.0.1
pnpm lint           # eslint .
pnpm typecheck      # tsc --noEmit
pnpm test           # vitest run
pnpm test:e2e       # playwright test
pnpm db:generate    # drizzle-kit generate (migrasi dijalankan otomatis saat server start)
```

## Struktur folder (usulan)
```
app/
  layout.tsx · page.tsx · globals.css     # token DESIGN.md di sini
  chat/[id]/page.tsx
  api/
    chat/route.ts                         # POST stream
    chats/route.ts · chats/[id]/route.ts · chats/[id]/messages/route.ts
    providers/route.ts · providers/[id]/test/route.ts
    credits/route.ts · credits/[provider]/route.ts
    usage/route.ts
components/
  sidebar/ · header/ · thread/ · composer/ · inspector/ · keys/
  ui/                                     # pembungkus Radix (Dialog, Slider, Tooltip, Dropdown)
config/models.ts                          # daftar provider & model + harga
lib/
  server/                                 # server-only: env.ts, providers.ts, db.ts
  db/schema.ts
  cost.ts · usage.ts · dates.ts           # fungsi murni, mudah dites
stores/ui.ts                              # Zustand
drizzle/                                  # migrasi
tests/                                    # Vitest
e2e/                                      # Playwright
data/                                     # bridge.db (gitignored)
```
