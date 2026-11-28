# DESIGN.md — Bridge (Chat UI untuk API key pribadi)

Dokumen ini adalah acuan visual dan interaksi. Semua komponen harus mengikuti token di bawah. Jangan menambah warna, radius, atau ukuran font di luar daftar ini tanpa memperbarui dokumen ini dulu.

## 1. Prinsip

1. **Konten dulu.** Antarmuka nyaris tak terlihat: putih, abu-abu lembut, satu warna aksen (biru). Tidak ada gradien, glow, atau emoji sebagai ikon.
2. **Gaya Apple, bukan tiruan Apple.** Pakai font sistem, jarak lega, radius membulat, separator tipis. Jangan memakai logo, ikon SF Symbols, atau aset milik Apple.
3. **Biaya selalu terlihat.** Token dan biaya tampil di header, di tiap balasan, dan di sidebar.
4. **Ganti model tanpa pindah halaman.** Model picker ada di header, bukan di menu settings.
5. **Keyboard-first.** Semua aksi utama punya shortcut.

## 2. Design tokens

### Warna

| Token | Hex | Pemakaian |
|---|---|---|
| `--bg` | `#FFFFFF` | Area chat, kartu |
| `--bg-sidebar` | `#F5F5F7` | Sidebar, blok kode |
| `--bg-inspector` | `#FBFBFD` | Panel kanan |
| `--fill-tertiary` | `rgba(118,118,128,.12)` | Search field, segmented control |
| `--hover` | `rgba(0,0,0,.05)` | Hover item list |
| `--selected` | `rgba(0,0,0,.07)` | Item list aktif |
| `--text` | `#1D1D1F` | Teks utama, tombol kirim |
| `--text-secondary` | `#6E6E73` | Label, meta, timestamp (lolos 4.5:1 di `#F5F5F7`) |
| `--text-segment-off` | `#48484A` | Segmen tidak aktif |
| `--text-on-accent` | `#FFFFFF` | Teks di atas `--accent` (bubble user) |
| `--separator` | `#E5E5EA` | Border kartu, sidebar |
| `--separator-soft` | `#F0F0F2` | Border header, baris dalam kartu |
| `--border-input` | `#D2D2D7` | Border composer |
| `--accent` | `#0071E3` | Slider, progress, indikator aktif, border fokus (bukan warna teks) |
| `--bubble` | `#0071E3` | Bubble user, bg di balik `--text-on-accent` |
| `--link` | `#0066CC` | Link, tombol teks ("Salin"), ikon/chip aktif |
| `--success` | `#34C759` | Dot status key valid |
| `--success-text` / `--success-bg` | `#1E7E34` / `#E3F5E8` | Badge "3 aktif" |
| `--danger` | `#D70015` | Error, key invalid |
| `--warning` | `#B25000` | Mendekati batas budget |
| `--overlay` | `rgba(0,0,0,.2)` | Latar di belakang drawer |

**Dark mode** (class `.dark` di `<html>`; pilihan Sistem / Terang / Gelap di footer sidebar): `--bg #1C1C1E`, `--bg-sidebar #2C2C2E`, `--text #F5F5F7`, `--text-secondary #98989D`, `--separator #38383A`, `--accent #0A84FF`, `--bg-inspector #242426`, `--text-segment-off #D1D1D6`, `--separator-soft #2C2C2E`, `--border-input #48484A`, `--bubble #0A6AD6`, `--link #64ACFF`, `--success #30D158`, `--success-text #63DD82`, `--success-bg #1D3A26`, `--danger #FF7A73`, `--warning #FFB340`. Nilai rgba (`--fill-tertiary`, `--hover`, `--selected`, `--overlay`, focus ring) ada di `app/globals.css`.

Teks `--text-secondary` hanya dipakai di atas `--bg`, `--bg-sidebar`, `--bg-inspector`, atau `--hover` di atas `--bg`. Di atas `--fill-tertiary`, `--selected`, dan `--hover` sidebar pakai `--text-segment-off` (kontras diuji `tests/contrast.test.ts`).

### Tipografi

```css
--font-sans: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Inter", system-ui, sans-serif;
--font-mono: "JetBrains Mono", ui-monospace, "SF Mono", Menlo, monospace;
letter-spacing: -0.01em;
-webkit-font-smoothing: antialiased;
```

Inter dan JetBrains Mono dimuat sebagai fallback (Windows/Linux), lewat `next/font`.

| Peran | Ukuran / line-height | Weight |
|---|---|---|
| Judul chat, nama app | 15 / 1.3 | 600 |
| Isi pesan | 15 / 1.6 (bot), 1.45 (user) | 400 |
| Item list, tombol | 13 / 1.3 | 500 |
| Label section | 13 | 600 |
| Meta, caption, label grup | 11–12 | 400 / 600 |
| Angka statistik | 17 | 600 |
| Kode | 13 / 1.55 mono | 400 |

### Spasi, radius, bayangan

- Skala spasi: `2, 4, 6, 8, 10, 12, 14, 16, 20, 24, 28, 32` px.
- Radius: `7` (tombol kecil, segmen), `8–9` (item list, search), `12` (kartu, blok kode), `20` (bubble), `22` (composer), `6` (sudut ekor bubble user), `16` (modal), `99` (pill, badge), `50%` (avatar, tombol bulat).
- Bayangan: hanya dua. Composer `0 4px 24px rgba(0,0,0,.06)`, segmen aktif `0 1px 3px rgba(0,0,0,.12)`.
- Focus ring: `outline: 3px solid rgba(0,113,227,.45); outline-offset: 2px`.
- Implementasi: `app/globals.css`. Utility Tailwind: warna `bg-/text-/border-` + `bg`, `sidebar`, `inspector`, `fill-tertiary`, `hover`, `selected`, `text`, `secondary`, `segment-off`, `on-accent`, `separator`, `separator-soft`, `border-input`, `accent`, `bubble`, `link`, `success`, `success-text`, `success-bg`, `danger`, `warning`, `overlay`; radius `rounded-btn/item/search/card/modal/bubble/bubble-tail/composer/pill/round`; bayangan `shadow-composer/segment`; teks `text-title/body/body-user/item/label/meta/caption/stat/code`. Palet, radius, bayangan, dan ukuran teks bawaan Tailwind dimatikan.

### Ikon

Ikon garis (stroke 1.8–2, linecap round), 14–18 px. Gunakan **Lucide** (`lucide-react`). Ikon tanpa teks wajib punya `aria-label`.

## 3. Layout

```
┌──────────┬──────────────────────────────────┬────────────┐
│ Sidebar  │ Header: judul · model picker ·   │            │
│ 268–300  │ token/biaya · toggle inspector   │ Inspector  │
│          ├──────────────────────────────────┤ 300 px     │
│ Search   │                                  │ (bisa      │
│ Riwayat  │  Thread (max-width 760, center)  │  ditutup)  │
│ ...      │                                  │            │
│ API Keys │  Composer mengambang             │            │
│ Profil   │                                  │            │
└──────────┴──────────────────────────────────┴────────────┘
```

- Tinggi header: 56 px.
- Padding thread: 32 px atas, 24 px samping; jarak antar pesan 28 px.
- Breakpoint:
  - `≥ 1280`: tiga kolom.
  - `1024–1279`: inspector jadi overlay drawer dari kanan.
  - `< 1024`: sidebar jadi drawer dari kiri (tombol hamburger di header).
  - `< 640`: model picker jadi dropdown, meta token disembunyikan dari header.

## 4. Komponen

### Sidebar
- Logo (kotak 28 px, `--text`, ikon pulse putih) + "Bridge" + tombol **Chat baru** (ikon pensil).
- Search field (`⌘K` fokus ke sini), tinggi 34 px.
- Riwayat dikelompokkan: **Hari ini / Kemarin / 7 hari terakhir / Lebih lama**. Tiap item: judul (truncate) + nama model (11 px secondary).
- Hover item: tampilkan menu `⋯` (Ganti nama, Pin, Hapus).
- Footer: tombol **API Keys** dengan badge jumlah key aktif, lalu avatar + nama + "Bulan ini: $x · y token". Kalau ada kredit yang hampir hangus, baris tambahan `--warning`: "Kredit OpenAI hangus 5 hari lagi · sisa $8.20".

### Header
- Kiri: judul chat (klik dua kali untuk rename).
- Tengah: **segmented control** provider (Claude / GPT / Gemini / …). Panah kecil di segmen aktif membuka daftar model provider itu.
- Kanan: `{token} tok · ${biaya}` (mono 12 px) + tombol toggle inspector (aktif = ikon biru, bg biru 10%).

### Pesan
- **User:** bubble kanan, `--bubble`, teks putih, radius `20 20 6 20`, max-width 72%.
- **Asisten:** tanpa bubble. Avatar 28 px kiri, nama model (12 px 600 secondary), isi markdown, lalu action bar: Salin, Ulangi dengan model lain, Edit (pesan user), dan meta `412 tok · 1,8 dtk`.
- **Blok kode:** bg `--bg-sidebar`, border, radius 12, header bahasa + tombol "Salin", syntax highlight tema terang yang kalem.
- **Streaming:** kursor caret berkedip di akhir teks. Tombol kirim berubah jadi tombol **Stop** (kotak).
- **Error:** kartu kecil border `--danger` dengan pesan jelas ("Key OpenAI ditolak (401). Periksa di API Keys.") + tombol Coba lagi.

### Composer
- Kartu radius 22, border `--border-input`, bayangan composer.
- Textarea auto-grow (1–10 baris), placeholder "Tanya apa saja ke {model}…".
- Kiri bawah: Lampirkan (+), chip **System prompt** (aktif = chip biru muda).
- Kanan bawah: hint "↵ kirim · ⇧↵ baris baru" + tombol kirim bulat hitam 34 px (disabled = opacity .3).
- Di bawah kartu: caption 11 px tentang pengiriman langsung ke provider.

### Inspector
Section berurutan, jarak 22 px:
1. **Provider & model** — kartu list: Provider, Model, API key (dot status + key tersamar).
2. **Parameter** — slider Temperature (0–2) dan Max tokens, nilai mono di kanan.
3. **System prompt** — textarea, bisa simpan sebagai preset.
4. **Pemakaian chat ini** — dua kartu angka (Input/Output), progress bar konteks, caption "x dari y token konteks".

### Modal API Keys & Kredit
- Modal sheet 560 px, radius 16.
- Satu baris per provider: nama, status (Tidak ada / Valid / Ditolak), `••••last4`, tombol **Tes**.
- Di bawahnya: field kredit awal (USD), tanggal mulai, tanggal kedaluwarsa, lalu progress bar sisa kredit (`--accent`; jadi `--warning` kalau sisa < 20% atau hangus < 7 hari).
- Provider tanpa key menampilkan petunjuk: "Tambahkan `OPENAI_API_KEY` di `.env.local`, lalu restart."
- Caption: "Sisa kredit dihitung dari pemakaian di Bridge saja."

## 5. State kosong & onboarding

- **Belum ada key:** tengah layar, judul "Belum ada API key", petunjuk singkat mengisi `.env.local`, contoh baris env dalam blok kode, tombol "Cek ulang".
- **Chat baru:** judul "Mau bahas apa?" + 3–4 contoh prompt sebagai chip.
- **Riwayat kosong:** teks secondary "Belum ada percakapan."

## 6. Gerak

- Durasi 150–200 ms, `cubic-bezier(.2,.8,.2,1)`.
- Inspector & drawer: slide + fade.
- Pesan baru: fade-in 120 ms, tanpa bounce.
- Hormati `prefers-reduced-motion`.

## 7. Shortcut

| Shortcut | Aksi |
|---|---|
| `⌘/Ctrl K` | Cari chat |
| `⌘/Ctrl N` | Chat baru |
| `⌘/Ctrl .` | Toggle inspector |
| `⌘/Ctrl 1–9` | Pilih provider |
| `Enter` / `Shift+Enter` | Kirim / baris baru |
| `Esc` | Stop streaming / tutup modal |
| `↑` (composer kosong) | Edit pesan terakhir |

## 8. Aksesibilitas

- Kontras teks ≥ 4.5:1, termasuk label 11 px.
- Semua kontrol berupa `<button>`, `<a>`, `<input>` asli, punya label.
- Model picker: `role="radiogroup"` + `aria-checked`.
- Area pesan: `aria-live="polite"` untuk balasan yang sedang streaming.
- Target sentuh minimal 34 px (desktop), 44 px di < 640 px.
