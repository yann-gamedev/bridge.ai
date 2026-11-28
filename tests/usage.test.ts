import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/usage/route";
import { chats, messages } from "@/lib/db/schema";
import { getDb } from "@/lib/server/db";

vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("@/lib/server/db", () => ({ getDb: vi.fn() }));

describe("GET /api/usage", () => {
  let sqlite: Database.Database;

  beforeEach(() => {
    sqlite = new Database(":memory:");
    sqlite.pragma("foreign_keys = ON");
    const db = drizzle(sqlite);
    migrate(db, { migrationsFolder: "drizzle" });
    vi.mocked(getDb).mockReturnValue(db);
  });

  afterEach(() => {
    vi.useRealTimers();
    sqlite.close();
  });

  function request(query = "") {
    return GET(new Request(`http://localhost/api/usage${query}`));
  }

  it("jumlahkan token dan kuota tersimpan dalam batas bulan UTC", async () => {
    const db = getDb();
    const createdAt = "2025-01-01T00:00:00.000Z";
    db.insert(chats).values({
      id: "chat", title: "Tes", providerId: "tokenflow", modelId: "model",
      createdAt, updatedAt: createdAt,
    }).run();

    const base = { chatId: "chat", content: "", parts: [] };
    const usage = { inputTokens: 10, outputTokens: 5, billedTokens: 53 };
    db.insert(messages).values([
      { ...base, ...usage, id: "before", role: "assistant", createdAt: "2025-01-31T23:59:59.999Z" },
      { ...base, ...usage, id: "first", role: "assistant", createdAt: "2025-02-01T00:00:00.000Z" },
      { ...base, id: "last", role: "assistant", inputTokens: 20, outputTokens: 5, billedTokens: 25, createdAt: "2025-02-28T23:59:59.999Z" },
      { ...base, id: "user", role: "user", createdAt: "2025-02-15T12:00:00.000Z" },
      { ...base, ...usage, id: "after", role: "assistant", createdAt: "2025-03-01T00:00:00.000Z" },
    ]).run();

    const response = await request("?month=2025-02");
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      month: "2025-02", inputTokens: 30, outputTokens: 10, billedTokens: 78,
    });

    db.delete(chats).run();
    expect(await (await request("?month=2025-02")).json()).toMatchObject({ billedTokens: 0 });
  });

  it("pakai bulan berjalan dan kembalikan nol jika kosong", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2025-12-31T23:59:59.999Z"));
    expect(await (await request()).json()).toEqual({
      month: "2025-12", inputTokens: 0, outputTokens: 0, billedTokens: 0,
    });
  });

  it.each(["", "2025-00", "2025-13", "2025-2", "2025-02-01", "25-02"])("tolak bulan %j", async (month) => {
    expect((await request(`?month=${month}`)).status).toBe(400);
  });
});
