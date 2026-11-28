import { afterEach, describe, expect, it, vi } from "vitest";
import { defaultModel } from "@/config/models";
import {
  attachmentType,
  bodySizeError,
  checkFiles,
  isSupportedFilePart,
  MAX_BODY_BYTES,
  requestBytes,
  withoutFiles,
} from "@/lib/attachments";
import type { BridgeUIMessage } from "@/lib/chat";
import { parseChatRequest } from "@/lib/chat-request";
import { exportChatToMarkdown, exportFilename } from "@/lib/export";
import { matchShortcut } from "@/lib/shortcuts";
import { isDark, parseTheme, THEME_KEY, THEME_SCRIPT } from "@/lib/theme";
import { GROUP_GAP, GROUP_HEADER_HEIGHT, layoutGroups, renderedIndexes, ROW_PITCH, visibleRange } from "@/lib/virtual";

const png = { type: "file" as const, mediaType: "image/png", filename: "a.png", url: "data:image/png;base64,AAAA" };
const pdf = { type: "file" as const, mediaType: "application/pdf", filename: "b.pdf", url: "data:application/pdf;base64,AAAA" };
const user = (parts: BridgeUIMessage["parts"]): BridgeUIMessage => ({ id: "u", role: "user", parts });

describe("exportChatToMarkdown", () => {
  it("menulis judul, peran, lampiran tanpa isi base64, status, dan token", () => {
    const md = exportChatToMarkdown({ title: "Judul\nbaru", createdAt: "2026-11-29T03:04:05.000Z" }, [
      user([png, { type: "text", text: "Lihat ini" }]),
      {
        id: "a", role: "assistant", parts: [{ type: "text", text: "**Oke**\n\n```ts\nx\n```" }],
        metadata: { modelId: "model-x", inputTokens: 100, outputTokens: 312 },
      },
      { id: "b", role: "assistant", parts: [{ type: "text", text: "Sebagian" }], metadata: { aborted: true } },
    ]);
    expect(md).toBe([
      "# Judul baru", "Dibuat: 2026-11-29 03:04 UTC",
      "## Anda", "- Lampiran: a.png", "Lihat ini",
      "## model-x", "**Oke**\n\n```ts\nx\n```", "_412 tok_",
      "## Asisten", "Sebagian", "_Dihentikan._",
    ].join("\n\n") + "\n");
    expect(md).not.toContain("base64");
  });
  it("nama file aman", () => {
    expect(exportFilename('a/b: "c"?')).toBe("a b c.md");
    expect(exportFilename("  ... ")).toBe("chat.md");
    expect(exportFilename("CON")).toBe("chat.md");
    expect(exportFilename("x".repeat(200))).toHaveLength(83);
  });
});

describe("lampiran", () => {
  it("menerima gambar dan PDF saja", () => {
    const { accepted, error } = checkFiles([
      { name: "a.png", type: "image/png", size: 10 },
      { name: "b.PDF", type: "", size: 10 },
      { name: "c.zip", type: "application/zip", size: 10 },
      { name: "d.png", type: "image/png", size: 0 },
    ], 0);
    expect(accepted.map((f) => f.name)).toEqual(["a.png", "b.PDF"]);
    expect(error).toContain("c.zip tidak didukung");
    expect(error).toContain("d.png kosong");
    expect(attachmentType({ name: "b.PDF", type: "" })).toBe("application/pdf");
  });
  it("batas 2 MiB dihitung setelah base64 dan termasuk riwayat", () => {
    const size = (MAX_BODY_BYTES / 4) * 3;
    const file = { name: "besar.png", type: "image/png", size };
    expect(checkFiles([file], 0).accepted).toHaveLength(1);
    expect(checkFiles([file], 1)).toMatchObject({ accepted: [], error: expect.stringContaining("2 MiB") });
    expect(checkFiles([file, { ...file, name: "kedua.png" }], 0).accepted.map((f) => f.name)).toEqual(["besar.png"]);
    expect(bodySizeError(MAX_BODY_BYTES)).toBeNull();
    expect(bodySizeError(MAX_BODY_BYTES + 1)).toContain("2,1 MiB, melebihi batas 2 MiB");
  });
  it("metadata Bridge tidak ikut dihitung, teks non-ASCII dihitung per byte", () => {
    const message = user([{ type: "text", text: "é" }]);
    const withMetadata = { ...message, metadata: { error: "x".repeat(999) } };
    expect(requestBytes([withMetadata])).toBe(requestBytes([message]));
    expect(requestBytes([message])).toBe(requestBytes([user([{ type: "text", text: "ab" }])]));
  });
  it("hanya data URL gambar/PDF yang boleh diteruskan", () => {
    expect(isSupportedFilePart(png)).toBe(true);
    expect(isSupportedFilePart(pdf)).toBe(true);
    expect(isSupportedFilePart({ ...png, url: "http://169.254.169.254/x.png" })).toBe(false);
    expect(isSupportedFilePart({ ...png, mediaType: "text/html", url: "data:text/html;base64,AAAA" })).toBe(false);
    expect(isSupportedFilePart({ ...png, url: "data:text/html;base64,AAAA" })).toBe(false);
  });
  it("model tanpa vision menerima keterangan teks", () => {
    expect(withoutFiles([user([png, { type: "text", text: "x" }])])[0].parts).toEqual([
      { type: "text", text: "[Lampiran: a.png]" }, { type: "text", text: "x" },
    ]);
  });
});

describe("parseChatRequest dengan lampiran", () => {
  const base = { providerId: "p", modelId: "m" };
  const catalog = (vision: boolean) => [{
    id: "p", name: "P", envName: "P", models: [{ ...defaultModel, id: "m", vision }],
  }];
  it("vision menerima gambar + PDF", () => {
    expect(parseChatRequest({ ...base, messages: [user([png, pdf])] }, catalog(true)).ok).toBe(true);
  });
  it("tanpa vision menolak lampiran di pesan terakhir saja", () => {
    expect(parseChatRequest({ ...base, messages: [user([png])] }, catalog(false)))
      .toMatchObject({ ok: false, code: "unsupported_attachment" });
    expect(parseChatRequest({ ...base, messages: [user([png]), user([{ type: "text", text: "x" }])] }, catalog(false)).ok).toBe(true);
  });
  it("menolak URL jarak jauh, part rusak, dan body terlalu besar", () => {
    expect(parseChatRequest({ ...base, messages: [user([{ ...png, url: "https://x.test/a.png" }])] }, catalog(true)))
      .toMatchObject({ ok: false, code: "unsupported_attachment" });
    expect(parseChatRequest({ ...base, messages: [{ role: "user", parts: [null] }] }, catalog(true)).ok).toBe(false);
    const big = { ...png, url: `data:image/png;base64,${"A".repeat(MAX_BODY_BYTES)}` };
    expect(parseChatRequest({ ...base, messages: [user([big])] }, catalog(true)))
      .toMatchObject({ ok: false, code: "payload_too_large" });
  });
});

describe("virtualisasi riwayat", () => {
  it("posisi grup bertumpuk dengan header dan jarak", () => {
    const { boxes, height } = layoutGroups([2, 3]);
    const first = GROUP_HEADER_HEIGHT + 2 * ROW_PITCH;
    expect(boxes).toEqual([
      { top: 0, height: first },
      { top: first + GROUP_GAP, height: GROUP_HEADER_HEIGHT + 3 * ROW_PITCH },
    ]);
    expect(height).toBe(boxes[1].top + boxes[1].height);
    expect(layoutGroups([]).height).toBe(0);
  });
  it("500 chat hanya merender sekitar area terlihat dan mencakup semua barisnya", () => {
    const view = { viewport: 600, groupTop: 0, count: 500 };
    expect(visibleRange({ ...view, scrollTop: 0 })[0]).toBe(0);
    expect(visibleRange({ ...view, scrollTop: 1e6 })).toEqual([500, 500]);
    for (let scrollTop = 0; scrollTop < 500 * ROW_PITCH - 600; scrollTop += 331) {
      const [start, end] = visibleRange({ ...view, scrollTop });
      expect(end - start).toBeLessThan(30);
      expect(start * ROW_PITCH + GROUP_HEADER_HEIGHT).toBeLessThanOrEqual(Math.max(scrollTop, GROUP_HEADER_HEIGHT));
      expect(Math.min(500, end) * ROW_PITCH + GROUP_HEADER_HEIGHT).toBeGreaterThanOrEqual(scrollTop + 600);
    }
  });
  it("grup di luar area tidak merender baris", () => {
    expect(visibleRange({ scrollTop: 0, viewport: 600, groupTop: 20_000, count: 100 })).toEqual([0, 0]);
  });
  it("baris fokus dipertahankan tanpa duplikat", () => {
    expect(renderedIndexes([2, 4], 0)).toEqual([0, 2, 3]);
    expect(renderedIndexes([2, 4], 3)).toEqual([2, 3]);
    expect(renderedIndexes([2, 4], 9)).toEqual([2, 3, 9]);
    expect(renderedIndexes([0, 0], -1)).toEqual([]);
  });
});

describe("shortcut", () => {
  const key = (key: string, mods = {}) =>
    matchShortcut({ key, ctrlKey: true, metaKey: false, altKey: false, shiftKey: false, ...mods });
  it("memetakan ⌘/Ctrl", () => {
    expect([key("k"), key("K"), key("n"), key("."), key("1"), key("9")]).toEqual(["search", "search", "new", "inspector", 0, 8]);
    expect(key("k", { ctrlKey: false, metaKey: true })).toBe("search");
  });
  it("mengabaikan AltGr, Shift, 0, dan tombol tanpa modifier", () => {
    expect([key("1", { altKey: true }), key("n", { shiftKey: true }), key("0"), key("k", { ctrlKey: false })])
      .toEqual([null, null, null, null]);
  });
});

describe("tema", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("nilai tidak dikenal jadi sistem", () => {
    expect([parseTheme("dark"), parseTheme("x"), parseTheme(null)]).toEqual(["dark", "system", "system"]);
    expect([isDark("system", true), isDark("light", true), isDark("dark", false)]).toEqual([true, false, true]);
  });
  it.each([
    [null, true, true], [null, false, false], ["system", true, true], ["light", true, false], ["dark", false, true],
  ])("script awal: simpanan %s, sistem gelap %s → .dark %s", (stored, matches, expected) => {
    const toggle = vi.fn();
    const onSystem = vi.fn();
    new Function("matchMedia", "localStorage", "document", "addEventListener", THEME_SCRIPT)(
      () => ({ matches, addEventListener: onSystem }),
      { getItem: (k: string) => (k === THEME_KEY ? stored : null) },
      { documentElement: { classList: { toggle } } },
      vi.fn(),
    );
    expect(toggle).toHaveBeenCalledWith("dark", expected);
    expect(onSystem).toHaveBeenCalledWith("change", expect.any(Function));
  });
});
