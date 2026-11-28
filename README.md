# Bridge

Antarmuka web chat **lokal** (`127.0.0.1:3000`) untuk memakai API key LLM milik sendiri tanpa login, tanpa server perantara, dan dengan riwayat percakapan serta pelacak kuota token yang tersimpan di SQLite lokal (`data/bridge.db`).

## Fitur Utama

- **Streaming & Stop**: Balasan mengalir real-time via Route Handler `/api/*`, dukungan tombol **Stop** / `Esc`, dan kartu error terstruktur (401, 413, 422, 429, 502, 503, timeout) dengan tombol **Coba lagi** manual.
- **Multi-provider OpenAI-compatible**: Mendukung TokenFlow (`deepseek-v4.1-flash-1017-mod`) serta provider kompatibel OpenAI lainnya melalui konfigurasi `.env.local` (`CUSTOM_<NAMA>_API_KEY`, `CUSTOM_<NAMA>_BASE_URL`, `CUSTOM_<NAMA>_MODELS`).
- **Ganti Model & Ulangi Balasan**: Pilih provider/model langsung dari header dan ulangi balasan tertentu dengan model lain tanpa kehilangan kelanjutan thread.
- **Persistensi SQLite + Pelacak Kuota**: Riwayat chat, parameter (`temperature`, `maxTokens`, `systemPrompt`), pemakaian token/kuota (`billed_tokens = (input + output) × multiplier`), dan paket kuota tersimpan di `data/bridge.db`.
- **Keyboard-first, Dark Mode & Aksesibilitas**: Shortcut `⌘/Ctrl K` (cari), `⌘/Ctrl N` (chat baru), `⌘/Ctrl .` (inspector), `⌘/Ctrl 1–9` (pilih provider), `↑` (edit pesan terakhir), ekspor ke Markdown, lampiran gambar/PDF (model `vision`), virtualisasi riwayat `> 200` item, dan tema Sistem/Terang/Gelap.

## Prasyarat

- **Node.js** 24+
- **pnpm** 9+
- **Windows (opsional untuk addon native `better-sqlite3`)**: Visual Studio Build Tools C++ jika perlu kompilasi dari source.

## Setup

1. Pasang dependensi:

   ```bash
   pnpm install
   ```

   > **Catatan Windows + Visual Studio 18 (2026):** Jika `node-gyp` bawaan `pnpm` gagal menemukan MSBuild, jalankan:
   > ```powershell
   > pnpm install --ignore-scripts
   > Push-Location node_modules\.pnpm\better-sqlite3@13.2.0\node_modules\better-sqlite3
   > npx --yes node-gyp@12 rebuild
   > Pop-Location
   > ```

2. Salin `.env.example` menjadi `.env.local` lalu isi API key Anda:

   ```bash
   cp .env.example .env.local
   ```

   Contoh isi `.env.local`:

   ```dotenv
   CUSTOM_TOKENFLOW_API_KEY=sk-tf-isi-key-anda-di-sini
   CUSTOM_TOKENFLOW_BASE_URL=https://api.tokenflow.id/v1

   # Opsional: provider OpenAI-compatible tambahan
   # CUSTOM_OPENROUTER_API_KEY=sk-or-...
   # CUSTOM_OPENROUTER_BASE_URL=https://openrouter.ai/api/v1
   # CUSTOM_OPENROUTER_MODELS=openai/gpt-4o-mini,anthropic/claude-3.5-sonnet
   ```

   > **Keamanan:** `.env.local` dan `data/` masuk `.gitignore`. API key hanya dibaca oleh modul server (`import "server-only"`) dan tidak pernah dikirim ke browser, bundle `.next/static`, respons API, ataupun log server.

## Menjalankan Aplikasi

### Mode Produksi Lokal (Direkomendasikan)

Menjalankan migrasi database SQLite, membuild Next.js, lalu menjalankan server khusus di `127.0.0.1:3000`:

```bash
pnpm start:local
```

Buka `http://127.0.0.1:3000` di browser. Server hanya listen pada `127.0.0.1` sehingga tidak dapat diakses dari IP lain di jaringan lokal.

### Mode Pengembangan

```bash
pnpm dev
```

## Backup & Restore Database

Seluruh chat, pesan, dan catatan kuota disimpan di `data/bridge.db` (mode WAL). Untuk membuat salinan backup yang aman saat aplikasi berjalan maupun berhenti:

```bash
pnpm backup
```

File backup akan disimpan ke `data/backup/bridge-YYYY-MM-DD_HH-mm-ss.db`.

Untuk memulihkan dari backup:
1. Hentikan server Bridge terlebih dahulu.
2. Ganti `data/bridge.db` (dan hapus `data/bridge.db-wal` / `data/bridge.db-shm` bila ada) dengan file dari `data/backup/`.
3. Jalankan ulang `pnpm start:local`.

## Pengujian & Verifikasi

```bash
pnpm lint        # ESLint
pnpm typecheck   # TypeScript check
pnpm test        # Unit & integrasi test (Vitest)
pnpm test:e2e    # E2E Playwright dengan mock provider (tanpa memakai kuota asli)
pnpm scan:keys   # Pindai .next/static untuk memastikan tidak ada key bocor
```
