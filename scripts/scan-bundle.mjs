import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const staticDir = join(root, ".next", "static");

if (!existsSync(staticDir)) {
  console.error("[scan:keys] Folder .next/static belum ada. Jalankan `pnpm build` terlebih dahulu.");
  process.exit(1);
}

function walk(dir) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else if (entry.isFile()) out.push(full);
  }
  return out;
}

/** Kumpulkan nilai API key asli dari .env.local dan process.env (abaikan contoh pendek/placeholder). */
function loadRealSecrets() {
  const secrets = new Set();
  const collect = (name, val) => {
    const trimmed = val?.trim();
    if (!trimmed || trimmed.length < 8 || trimmed === "sk-tf-...") return;
    if (/^(?:CUSTOM_[A-Z0-9_]+_API_KEY|(?:ANTHROPIC|OPENAI|GOOGLE_GENERATIVE_AI)_API_KEY)$/.test(name)) {
      secrets.add(trimmed);
    }
  };
  for (const [k, v] of Object.entries(process.env)) collect(k, v);
  const envLocal = join(root, ".env.local");
  if (existsSync(envLocal)) {
    for (const line of readFileSync(envLocal, "utf8").split(/\r?\n/)) {
      const m = /^\s*([A-Z0-9_]+)\s*=\s*(.+?)\s*$/.exec(line);
      if (m) collect(m[1], m[2].replace(/^['"]|['"]$/g, ""));
    }
  }
  return [...secrets];
}

const patterns = [
  { name: "Anthropic key", regex: /sk-ant-[A-Za-z0-9_-]{8,}/ },
  { name: "OpenAI key", regex: /sk-(?:proj|live|test)-[A-Za-z0-9_-]{10,}/ },
  { name: "Google AI key", regex: /AIza[0-9A-Za-z_-]{20,}/ },
  { name: "TokenFlow key", regex: /sk-tf-[A-Za-z0-9_-]{4,}/ },
];

const realSecrets = loadRealSecrets();
const files = walk(staticDir);
const findings = [];

for (const file of files) {
  const text = readFileSync(file, "utf8");
  for (const { name, regex } of patterns) {
    if (regex.test(text)) findings.push({ file, reason: name });
  }
  for (const secret of realSecrets) {
    if (text.includes(secret)) findings.push({ file, reason: "env secret value" });
  }
}

if (findings.length > 0) {
  console.error(`[scan:keys] Ditemukan ${findings.length} potensi kebocoran key di .next/static:`);
  for (const f of findings) console.error(` - ${f.reason}: ${f.file}`);
  process.exit(1);
}

console.log(`[scan:keys] Bersih: ${files.length} berkas di .next/static dipindai, 0 key ditemukan.`);
