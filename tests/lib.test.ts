import { describe, expect, it } from "vitest";
import { dateGroup, groupByDate } from "@/lib/dates";
import { formatCompact, formatDuration, formatTokens } from "@/lib/format";
import { billedTokens, sumUsage } from "@/lib/usage";

describe("format", () => {
  it("angka ringkas", () => {
    expect(formatCompact(412)).toBe("412");
    expect(formatCompact(3210)).toBe("3.210");
    expect(formatCompact(12_430)).toBe("12,4K");
    expect(formatCompact(1_234_567)).toBe("1,2M");
    expect(formatTokens(412)).toBe("412 tok");
  });
  it("durasi", () => {
    expect(formatDuration(1820)).toBe("1,8 dtk");
  });
});

describe("usage", () => {
  it("(input + output) × multiplier", () => {
    expect(billedTokens(100, 312, 3.5)).toBe(1442);
    expect(billedTokens(1, 2, 3.5)).toBe(11);
  });
});

it("menjumlahkan pemakaian tercatat dan memakai multiplier untuk data lama", () => {
  const providerId = "tokenflow";
  const modelId = "deepseek-v4.1-flash-1017-mod";
  expect(sumUsage([
    { role: "assistant", metadata: { providerId, modelId, inputTokens: 10, outputTokens: 10 } },
    { role: "assistant", metadata: { inputTokens: 3, outputTokens: 5, billedTokens: 25 } },
    { role: "assistant", metadata: { inputTokens: 1, outputTokens: 4 } },
    { role: "assistant", metadata: { inputTokens: 100 } },
    { role: "user", metadata: { inputTokens: 100, outputTokens: 100 } },
  ])).toEqual({ input: 14, output: 19, billed: 100 });
});

describe("dates", () => {
  const now = new Date(2026, 10, 29, 10, 0);
  it("berpindah grup tepat pada tengah malam lokal", () => {
    const edge = new Date(2027, 0, 1, 0, 0);
    expect(dateGroup(edge, edge)).toBe("Hari ini");
    expect(dateGroup(new Date(edge.getTime() - 1), edge)).toBe("Kemarin");
  });
  it("grup", () => {
    expect(dateGroup(new Date(2026, 10, 29, 0, 5), now)).toBe("Hari ini");
    expect(dateGroup(new Date(2026, 10, 28, 23, 59), now)).toBe("Kemarin");
    expect(dateGroup(new Date(2026, 10, 22, 12), now)).toBe("7 hari terakhir");
    expect(dateGroup(new Date(2026, 10, 21, 12), now)).toBe("Lebih lama");
  });
  it("urut terbaru dan buang grup kosong", () => {
    const groups = groupByDate(
      [
        { id: "a", updatedAt: new Date(2026, 10, 1).toISOString() },
        { id: "b", updatedAt: new Date(2026, 10, 29, 9).toISOString() },
        { id: "c", updatedAt: new Date(2026, 10, 29, 8).toISOString() },
      ],
      now,
    );
    expect(groups.map((g) => g.group)).toEqual(["Hari ini", "Lebih lama"]);
    expect(groups[0].items.map((i) => i.id)).toEqual(["b", "c"]);
  });
});
