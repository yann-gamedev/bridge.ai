import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET, PATCH } from "@/app/api/chats/[id]/messages/route";
import { chats, messages } from "@/lib/db/schema";
import { getDb } from "@/lib/server/db";

vi.mock("@/lib/server/db", () => ({ getDb: vi.fn() }));

const at = "2026-11-01T00:00:00.000Z";
const image = { type: "file" as const, mediaType: "image/png", filename: "a.png", url: "data:image/png;base64,AAAA" };

describe("PATCH /api/chats/[id]/messages", () => {
  let sqlite: Database.Database;

  beforeEach(() => {
    sqlite = new Database(":memory:");
    sqlite.pragma("foreign_keys = ON");
    const db = drizzle(sqlite);
    migrate(db, { migrationsFolder: "drizzle" });
    vi.mocked(getDb).mockReturnValue(db);

    const chat = { title: "Tes", providerId: "tokenflow", modelId: "m", createdAt: at, updatedAt: at };
    db.insert(chats).values([{ ...chat, id: "a" }, { ...chat, id: "b" }]).run();
    const row = (chatId: string, id: string, role: "user" | "assistant") => ({
      chatId, id, role, content: id, parts: [{ type: "text" as const, text: id }], createdAt: at,
    });
    // Pesan dua chat diselang-seling: urutan rowid tidak boleh membuat chat lain terpotong.
    db.insert(messages).values([
      row("a", "u1", "user"), row("b", "u1", "user"), row("a", "a1", "assistant"),
      { ...row("a", "u2", "user"), parts: [image, { type: "text", text: "u2" }] },
      row("b", "b1", "assistant"), row("a", "a2", "assistant"),
    ]).run();
  });

  afterEach(() => sqlite.close());

  const context = (id: string) => ({ params: Promise.resolve({ id }) });
  const patch = (id: string, body: unknown) => PATCH(
    new Request("http://localhost/x", { method: "PATCH", body: typeof body === "string" ? body : JSON.stringify(body) }),
    context(id),
  );
  const ids = async (id: string) =>
    (await (await GET(new Request("http://localhost/x"), context(id))).json()).map((m: { id: string }) => m.id);

  it("ganti teks, hapus pesan setelahnya, dan biarkan chat lain", async () => {
    const response = await patch("a", { messageId: "u1", text: "  baru  " });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ id: "u1", role: "user", parts: [{ type: "text", text: "baru" }] });
    expect(await ids("a")).toEqual(["u1"]);
    expect(await ids("b")).toEqual(["u1", "b1"]);
    expect(getDb().select().from(messages).all().find((m) => m.chatId === "a")?.content).toBe("baru");
    expect(getDb().select().from(messages).all().find((m) => m.chatId === "b")?.content).toBe("u1");
    expect(getDb().select().from(chats).all().find((c) => c.id === "a")?.updatedAt).not.toBe(at);
  });

  it("lampiran dipertahankan, pesan sebelumnya utuh", async () => {
    expect((await (await patch("a", { messageId: "u2", text: "" })).json()).parts).toEqual([image]);
    expect(await ids("a")).toEqual(["u1", "a1", "u2"]);
  });

  it.each([
    ["chat tidak ada", "x", { messageId: "u1", text: "y" }, 404],
    ["pesan tidak ada", "a", { messageId: "zz", text: "y" }, 404],
    ["pesan asisten", "a", { messageId: "a1", text: "y" }, 404],
    ["pesan milik chat lain", "a", { messageId: "b1", text: "y" }, 404],
    ["teks kosong tanpa lampiran", "a", { messageId: "u1", text: "  " }, 422],
    ["teks bukan string", "a", { messageId: "u1", text: 1 }, 422],
    ["bukan JSON", "a", "{", 422],
  ])("%s tidak mengubah apa pun", async (_, id, body, status) => {
    expect((await patch(id, body)).status).toBe(status);
    expect(await ids("a")).toEqual(["u1", "a1", "u2", "a2"]);
  });
});
