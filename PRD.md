# PRD.md — Bridge

## 1. Ringkasan

Bridge adalah web chat **lokal** (jalan di `localhost`) untuk memakai API key LLM yang sudah dimiliki (Anthropic, OpenAI, Google, dan provider kompatibel OpenAI seperti OpenRouter atau Groq). Tujuan utamanya: memanfaatkan kredit/usage API yang menganggur lewat satu antarmuka yang nyaman, sambil memantau berapa yang sudah terpakai.

## 2. Masalah

- Punya API key yang jarang terpakai karena tidak ada antarmuka yang nyaman.
- Playground resmi tiap provider terpisah-pisah, tidak menyimpan riwayat dengan rapi, dan tidak bisa membandingkan model.
- Sulit memantau biaya yang terpakai per chat dan per bulan.
- Tidak tahu berapa sisa kredit tiap provider, jadi kredit bisa hangus tanpa terpakai.

## 3. Tujuan & non-tujuan

**Tujuan (v1)**
- Chat dengan streaming dari minimal 3 provider memakai key sendiri.
- Ganti model di tengah percakapan.
- Riwayat chat tersimpan dan bisa dicari.
- Token dan estimasi biaya terlihat per pesan, per chat, dan per bulan.
- Key aman: tidak pernah terkirim ke browser.
- Pelacak kredit: sisa kredit per provider terlihat jelas.

**Bukan tujuan (v1)**
- Deploy online, multi-user, login, atau pembayaran. Aplikasi hanya jalan di komputer sendiri.
- Sinkronisasi antar perangkat.
- Aplikasi mobile native.
- Agent dengan tool calling, RAG, atau pencarian web.
- Generasi gambar/audio.

## 4. Pengguna

Satu pengguna (pemilik key), developer, membuka aplikasi di browser desktop pada `localhost`.

## 5. User stories

| ID | Sebagai pengguna, saya ingin… | Prioritas |
|---|---|---|
| US-01 | menambah, mengetes, mengganti, dan menghapus API key per provider | P0 |
| US-02 | mengirim pesan dan melihat balasan mengalir (streaming) | P0 |
| US-03 | memilih provider dan model dari header | P0 |
| US-04 | menghentikan balasan yang sedang berjalan | P0 |
| US-05 | melihat riwayat chat dikelompokkan per waktu, membuka, mengganti nama, dan menghapusnya | P0 |
| US-06 | melihat token & biaya per pesan, per chat, per bulan | P0 |
| US-07 | mengatur system prompt, temperature, max tokens per chat | P1 |
| US-08 | mengulang satu balasan dengan model lain untuk membandingkan | P1 |
| US-09 | mengedit pesan saya lalu membuat ulang balasan | P1 |
| US-10 | mencari chat dengan `⌘K` | P1 |
| US-11 | menyalin pesan dan blok kode | P1 |
| US-12 | melampirkan gambar/PDF ke model yang mendukung | P2 |
| US-13 | menyimpan system prompt sebagai preset | P2 |
| US-14 | memasukkan saldo/kredit awal per provider dan melihat sisa serta tanggal kedaluwarsanya | P1 |
| US-15 | mengekspor chat sebagai Markdown | P2 |
| US-16 | dark mode | P2 |

## 6. Kebutuhan fungsional

### 6.1 Provider & model
- Daftar provider dan model ada di satu file konfigurasi (`config/models.ts`): id, nama tampil, provider, panjang konteks, harga input/output per 1 juta token, dukungan vision.
- **ID model dan harga diambil dari dokumentasi resmi masing-masing provider saat implementasi**, jangan ditebak.
- Provider kompatibel OpenAI bisa ditambah dengan base URL kustom.

### 6.2 Chat
- Streaming lewat route server. Browser tidak pernah memanggil API provider langsung.
- Mengganti model di tengah chat diperbolehkan. Tiap pesan asisten menyimpan model yang membuatnya.
- Judul chat dibuat otomatis dari pesan pertama (pakai model termurah yang tersedia, atau potong 6 kata pertama).
- Error provider (401, 429, 5xx, timeout) ditampilkan sebagai kartu error di thread dengan tombol Coba lagi.

### 6.3 Pemakaian & biaya
- Simpan `input_tokens` dan `output_tokens` dari respons provider (bukan estimasi), lalu biaya dihitung dengan harga di config.
- Tampilkan di: meta pesan, header (total chat), inspector (detail + progress konteks), sidebar (total bulan berjalan).

### 6.4 API key
- Disimpan di file `.env.local` (`ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `GOOGLE_GENERATIVE_AI_API_KEY`, plus `CUSTOM_<NAMA>_API_KEY` + `CUSTOM_<NAMA>_BASE_URL` untuk provider kompatibel OpenAI). File ini masuk `.gitignore`.
- Server hanya membaca key dari env; UI hanya tahu provider mana yang aktif dan 4 karakter terakhir key.
- Halaman API Keys menampilkan status tiap provider (Tidak ada / Valid / Ditolak) dan tombol **Tes** (panggilan paling murah). Mengganti key dilakukan dengan mengedit `.env.local` lalu restart; UI menampilkan petunjuknya.

### 6.5 Pelacak kredit
- Per provider, pengguna bisa mengisi: kredit awal (USD), tanggal mulai hitung, dan tanggal kedaluwarsa (opsional).
- Sisa kredit = kredit awal − total biaya tercatat sejak tanggal mulai.
- Ditampilkan sebagai progress bar di halaman API Keys dan ringkas di footer sidebar ("Sisa $12.40 · hangus 14 hari lagi").
- Ini estimasi dari token yang tercatat di aplikasi. Pemakaian key di luar aplikasi tidak terhitung; UI menyebutkan hal ini.

### 6.6 Akses
- Server dev/produksi hanya listen di `127.0.0.1`, tanpa login.

## 7. Kebutuhan non-fungsional

- **Keamanan:** key tidak pernah ada di bundle klien, log, atau respons API. Server hanya bind ke `127.0.0.1`.
- **Kinerja:** token pertama tampil < 1 dtk setelah provider mulai mengirim; daftar riwayat 500 chat tetap mulus (virtualisasi bila perlu).
- **Aksesibilitas:** mengikuti bagian 8 di DESIGN.md.
- **Kemudahan jalan:** satu perintah `pnpm start:local` (build + start) dan data tersimpan di satu file SQLite `data/bridge.db`.

## 8. Stack yang direkomendasikan

| Bagian | Pilihan |
|---|---|
| Framework | Next.js (App Router) + TypeScript |
| Styling | Tailwind CSS, token dari DESIGN.md sebagai CSS variables |
| Komponen dasar | Radix UI primitives (dialog, dropdown, slider, tooltip) |
| Ikon | lucide-react |
| LLM | Vercel AI SDK (`ai` + provider `@ai-sdk/anthropic`, `@ai-sdk/openai`, `@ai-sdk/google`) |
| Database | SQLite (`better-sqlite3`) via Drizzle ORM |
| Markdown | react-markdown + remark-gfm, syntax highlight dengan Shiki |
| State klien | Zustand untuk UI state, AI SDK `useChat` untuk thread |
| Test | Vitest (unit), Playwright (alur utama) |

## 9. Model data

```
chats       id, title, pinned, system_prompt, temperature, max_tokens,
            created_at, updated_at
messages    id, chat_id, role (user|assistant|system), content,
            provider, model, input_tokens, output_tokens, cost_usd,
            latency_ms, error, created_at
credits     provider (pk), initial_usd, start_date, expires_at, updated_at
presets     id, name, system_prompt, created_at
```

## 10. API (route handler)

| Method & path | Fungsi |
|---|---|
| `POST /api/chat` | Kirim pesan, balas stream. Body: chatId, messages, provider, model, params |
| `GET /api/chats` · `POST` · `PATCH /:id` · `DELETE /:id` | CRUD chat |
| `GET /api/chats/:id/messages` | Ambil thread |
| `GET /api/providers` · `POST /api/providers/:id/test` | Status key per provider (tanpa key asli) |
| `GET /api/credits` · `PUT /api/credits/:provider` | Baca/ubah kredit awal & kedaluwarsa |
| `GET /api/usage?month=YYYY-MM` | Ringkasan biaya |

## 11. Metrik keberhasilan

- Dipakai minimal 4 hari per minggu selama sebulan pertama.
- Biaya yang tercatat selisih < 5% dari dashboard billing provider.
- Kredit yang punya tanggal kedaluwarsa terpakai sebelum hangus.
- Tidak ada key yang bocor ke klien (dicek dengan memindai bundle build dan respons API).

## 12. Rilis bertahap

1. **M1 — Fondasi:** layout statis sesuai desain, token, komponen.
2. **M2 — Chat jalan:** satu provider, streaming, stop.
3. **M3 — Multi-provider & persistensi:** model picker, riwayat di DB.
4. **M4 — Key & kredit:** status key, tes koneksi, pelacak kredit.
5. **M5 — Biaya & inspector:** parameter, system prompt, usage.
6. **M6 — Polish:** shortcut, empty state, error state, responsif, dark mode.
7. **M7 — Uji & skrip jalan lokal.**

## 13. Pertanyaan terbuka

- Provider apa saja yang key-nya dimiliki sekarang, dan berapa sisa kreditnya?
