export type DateGroup = "Hari ini" | "Kemarin" | "7 hari terakhir" | "Lebih lama";

export const DATE_GROUPS: DateGroup[] = ["Hari ini", "Kemarin", "7 hari terakhir", "Lebih lama"];

const DAY = 24 * 60 * 60 * 1000;

function startOfDay(d: Date): number {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

/** Kelompokkan tanggal relatif ke `now` (zona waktu lokal). */
export function dateGroup(date: Date, now: Date): DateGroup {
  const diffDays = Math.round((startOfDay(now) - startOfDay(date)) / DAY);
  if (diffDays <= 0) return "Hari ini";
  if (diffDays === 1) return "Kemarin";
  if (diffDays <= 7) return "7 hari terakhir";
  return "Lebih lama";
}

/** Urutkan terbaru dulu, lalu kelompokkan. Grup kosong tidak dikembalikan. */
export function groupByDate<T extends { updatedAt: string }>(
  items: T[],
  now: Date,
): { group: DateGroup; items: T[] }[] {
  const sorted = [...items].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return DATE_GROUPS.map((group) => ({
    group,
    items: sorted.filter((i) => dateGroup(new Date(i.updatedAt), now) === group),
  })).filter((g) => g.items.length > 0);
}
