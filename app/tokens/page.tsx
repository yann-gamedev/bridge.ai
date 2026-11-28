// Halaman referensi: semua token DESIGN.md §2 (buka /tokens).

type ColorToken = {
  name: string;
  value: string;
  usage: string;
  className: string; // kelas literal supaya terdeteksi Tailwind
};

const colors: ColorToken[] = [
  { name: "--bg", value: "#FFFFFF", usage: "Area chat, kartu", className: "bg-bg" },
  { name: "--bg-sidebar", value: "#F5F5F7", usage: "Sidebar, blok kode", className: "bg-sidebar" },
  { name: "--bg-inspector", value: "#FBFBFD", usage: "Panel kanan", className: "bg-inspector" },
  { name: "--fill-tertiary", value: "rgba(118,118,128,.12)", usage: "Search, segmented", className: "bg-fill-tertiary" },
  { name: "--hover", value: "rgba(0,0,0,.05)", usage: "Hover item list", className: "bg-hover" },
  { name: "--selected", value: "rgba(0,0,0,.07)", usage: "Item list aktif", className: "bg-selected" },
  { name: "--text", value: "#1D1D1F", usage: "Teks utama, tombol kirim", className: "bg-text" },
  { name: "--text-secondary", value: "#6E6E73", usage: "Label, meta, timestamp", className: "bg-secondary" },
  { name: "--text-segment-off", value: "#48484A", usage: "Segmen tidak aktif", className: "bg-segment-off" },
  { name: "--text-on-accent", value: "#FFFFFF", usage: "Teks di atas aksen", className: "bg-on-accent" },
  { name: "--separator", value: "#E5E5EA", usage: "Border kartu, sidebar", className: "bg-separator" },
  { name: "--separator-soft", value: "#F0F0F2", usage: "Border header", className: "bg-separator-soft" },
  { name: "--border-input", value: "#D2D2D7", usage: "Border composer", className: "bg-border-input" },
  { name: "--accent", value: "#0071E3", usage: "Slider, toggle aktif", className: "bg-accent" },
  { name: "--bubble", value: "#0071E3", usage: "Bubble user", className: "bg-bubble" },
  { name: "--link", value: "#0066CC", usage: "Link, tombol teks", className: "bg-link" },
  { name: "--success", value: "#34C759", usage: "Dot key valid", className: "bg-success" },
  { name: "--success-text", value: "#1E7E34", usage: "Teks badge aktif", className: "bg-success-text" },
  { name: "--success-bg", value: "#E3F5E8", usage: "Latar badge aktif", className: "bg-success-bg" },
  { name: "--danger", value: "#D70015", usage: "Error, key invalid", className: "bg-danger" },
  { name: "--warning", value: "#B25000", usage: "Mendekati batas", className: "bg-warning" },
  { name: "--overlay", value: "rgba(0,0,0,.2)", usage: "Latar drawer", className: "bg-overlay" },
];

const radii = [
  { name: "btn", px: "7", className: "rounded-btn" },
  { name: "item", px: "8", className: "rounded-item" },
  { name: "search", px: "9", className: "rounded-search" },
  { name: "card", px: "12", className: "rounded-card" },
  { name: "modal", px: "16", className: "rounded-modal" },
  { name: "bubble", px: "20", className: "rounded-bubble" },
  { name: "composer", px: "22", className: "rounded-composer" },
  { name: "pill", px: "99", className: "rounded-pill" },
  { name: "round", px: "50%", className: "rounded-round" },
];

const type = [
  { role: "Judul chat, nama app", spec: "15 / 1.3 · 600", className: "text-title" },
  { role: "Isi pesan (bot)", spec: "15 / 1.6 · 400", className: "text-body" },
  { role: "Isi pesan (user)", spec: "15 / 1.45 · 400", className: "text-body-user" },
  { role: "Item list, tombol", spec: "13 / 1.3 · 500", className: "text-item" },
  { role: "Label section", spec: "13 · 600", className: "text-label" },
  { role: "Meta", spec: "12 · 400", className: "text-meta" },
  { role: "Caption, label grup", spec: "11 · 400", className: "text-caption" },
  { role: "Angka statistik", spec: "17 · 600", className: "text-stat" },
  { role: "Kode", spec: "13 / 1.55 mono", className: "text-code font-mono" },
];

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-label text-secondary">{title}</h2>
      {children}
    </section>
  );
}

function ColorGrid() {
  return (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-3">
      {colors.map((c) => (
        <li key={c.name} className="overflow-hidden rounded-card border border-separator bg-bg">
          <div className={`h-14 border-b border-separator-soft ${c.className}`} aria-hidden />
          <div className="flex flex-col gap-0.5 p-2.5">
            <code className="text-meta font-semibold text-text">{c.name}</code>
            <span className="font-mono text-caption text-secondary">{c.value}</span>
            <span className="text-caption text-secondary">{c.usage}</span>
          </div>
        </li>
      ))}
    </ul>
  );
}

export default function TokensPage() {
  return (
    <main className="mx-auto flex w-full max-w-[var(--thread-max-w)] flex-col gap-8 px-6 py-8">
      <header className="flex flex-col gap-1">
        <h1 className="text-title">Bridge · Design tokens</h1>
        <p className="text-meta text-secondary">
          Semua nilai dari DESIGN.md §2, dipetakan ke utility Tailwind di app/globals.css.
        </p>
      </header>

      <Section title="Warna">
        <ColorGrid />
      </Section>

      <Section title="Dark mode (disiapkan, belum dipakai)">
        <div className="dark rounded-card border border-separator bg-bg p-4">
          <p className="mb-3 text-meta text-secondary">
            Pratinjau class <code>.dark</code>; hanya token yang didefinisikan DESIGN.md yang berubah.
          </p>
          <ColorGrid />
        </div>
      </Section>

      <Section title="Tipografi">
        <ul className="flex flex-col divide-y divide-separator-soft rounded-card border border-separator">
          {type.map((t) => (
            <li key={t.role} className="flex items-baseline justify-between gap-4 px-4 py-3">
              <span className={t.className}>{t.role}</span>
              <span className="shrink-0 font-mono text-caption text-secondary">
                {t.className.split(" ")[0]} · {t.spec}
              </span>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Radius">
        <ul className="flex flex-wrap gap-4">
          {radii.map((r) => (
            <li key={r.name} className="flex flex-col items-center gap-1.5">
              <div className={`size-16 border border-border-input bg-sidebar ${r.className}`} aria-hidden />
              <code className="text-caption text-secondary">
                {r.className} · {r.px}
              </code>
            </li>
          ))}
          <li className="flex flex-col items-center gap-1.5">
            <div
              className="flex h-16 items-center rounded-tl-bubble rounded-tr-bubble rounded-br-bubble-tail rounded-bl-bubble bg-accent px-4 text-body-user text-on-accent"
              aria-hidden
            >
              Bubble user
            </div>
            <code className="text-caption text-secondary">20 20 6 20</code>
          </li>
        </ul>
      </Section>

      <Section title="Bayangan & focus ring">
        <div className="flex flex-wrap items-center gap-6">
          <div className="rounded-composer border border-border-input bg-bg px-5 py-4 text-item shadow-composer">
            shadow-composer
          </div>
          <div className="rounded-btn bg-fill-tertiary p-0.5">
            <span className="block rounded-btn bg-bg px-3 py-1.5 text-item shadow-segment">shadow-segment</span>
          </div>
          <button type="button" className="rounded-btn bg-text px-3 py-2 text-item text-on-accent">
            Tab ke sini: focus ring
          </button>
        </div>
      </Section>

      <Section title="Status">
        <div className="flex flex-wrap items-center gap-3 text-item">
          <span className="rounded-pill bg-success-bg px-2.5 py-1 text-caption font-semibold text-success-text">
            1 aktif
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-2 rounded-round bg-success" aria-hidden /> Valid
          </span>
          <span className="text-danger">Ditolak (401)</span>
          <span className="text-warning">Kuota hampir habis</span>
          <a className="text-link" href="#">
            Salin
          </a>
        </div>
      </Section>
    </main>
  );
}
