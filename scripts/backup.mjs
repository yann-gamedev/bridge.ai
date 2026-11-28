import { existsSync, mkdirSync, statSync } from "node:fs";
import { join } from "node:path";
import Database from "better-sqlite3";

const dataDir = process.env.BRIDGE_DATA_DIR?.trim() || join(process.cwd(), "data");
const sourcePath = join(dataDir, "bridge.db");

if (!existsSync(sourcePath)) {
  console.error(`[backup] Database belum ditemukan di ${sourcePath}. Jalankan server terlebih dahulu.`);
  process.exit(1);
}

const backupDir = join(dataDir, "backup");
mkdirSync(backupDir, { recursive: true });

const now = new Date();
const pad = (n) => String(n).padStart(2, "0");
const stamp = [
  now.getFullYear(),
  pad(now.getMonth() + 1),
  pad(now.getDate()),
].join("-") + "_" + [pad(now.getHours()), pad(now.getMinutes()), pad(now.getSeconds())].join("-");

const targetPath = join(backupDir, `bridge-${stamp}.db`);
const sqlite = new Database(sourcePath, { readonly: true });

try {
  await sqlite.backup(targetPath);
  const { size } = statSync(targetPath);
  console.log(`[backup] Tersimpan: ${targetPath} (${size} byte)`);
} finally {
  sqlite.close();
}
