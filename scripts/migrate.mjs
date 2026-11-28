import { mkdirSync } from "node:fs";
import { join } from "node:path";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";

const dataDir = process.env.BRIDGE_DATA_DIR?.trim() || join(process.cwd(), "data");
mkdirSync(dataDir, { recursive: true });
const dbPath = join(dataDir, "bridge.db");

const sqlite = new Database(dbPath);
try {
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");
  const db = drizzle(sqlite);
  migrate(db, { migrationsFolder: join(process.cwd(), "drizzle") });
  console.log(`[db:migrate] Migrasi SQLite selesai: ${dbPath}`);
} finally {
  sqlite.close();
}
