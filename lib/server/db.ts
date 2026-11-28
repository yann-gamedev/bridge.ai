import "server-only";

import Database from "better-sqlite3";
import { drizzle, type BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

const globalDb = globalThis as typeof globalThis & { bridgeDb?: BetterSQLite3Database };

export function getDb() {
  if (globalDb.bridgeDb) return globalDb.bridgeDb;

  const directory = process.env.BRIDGE_DATA_DIR?.trim() || join(process.cwd(), "data");
  mkdirSync(directory, { recursive: true });
  const sqlite = new Database(join(directory, "bridge.db"));
  try {
    sqlite.pragma("journal_mode = WAL");
    sqlite.pragma("foreign_keys = ON");
    const db = drizzle(sqlite);
    migrate(db, { migrationsFolder: join(process.cwd(), "drizzle") });
    globalDb.bridgeDb = db;
    return db;
  } catch (error) {
    sqlite.close();
    throw error;
  }
}
