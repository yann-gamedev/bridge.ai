/** Virtualisasi riwayat chat (DESIGN.md §4 Sidebar). Fungsi murni, tinggi baris tetap. */

/** Di atas jumlah ini, daftar riwayat divirtualisasi. */
export const VIRTUALIZE_AFTER = 200;

export const ROW_HEIGHT = 46;
/** Baris + jarak 1 px antar item. */
export const ROW_PITCH = ROW_HEIGHT + 1;
export const GROUP_HEADER_HEIGHT = 21;
export const GROUP_GAP = 16;

export type GroupBox = { top: number; height: number };

/** Posisi tiap grup (header + item) di dalam daftar. */
export function layoutGroups(counts: readonly number[]): { boxes: GroupBox[]; height: number } {
  const boxes: GroupBox[] = [];
  let top = 0;
  for (const count of counts) {
    const height = GROUP_HEADER_HEIGHT + count * ROW_PITCH;
    boxes.push({ top, height });
    top += height + GROUP_GAP;
  }
  return { boxes, height: Math.max(0, top - GROUP_GAP) };
}

/**
 * Indeks item [start, end) sebuah grup yang perlu dirender untuk area
 * `scrollTop`..`scrollTop + viewport` (relatif ke awal daftar), plus `overscan`.
 */
export function visibleRange({ scrollTop, viewport, groupTop, count, overscan = 6 }: {
  scrollTop: number;
  viewport: number;
  groupTop: number;
  count: number;
  overscan?: number;
}): [start: number, end: number] {
  const from = scrollTop - groupTop - GROUP_HEADER_HEIGHT;
  const clamp = (n: number) => Math.min(count, Math.max(0, n));
  return [
    clamp(Math.floor(from / ROW_PITCH) - overscan),
    clamp(Math.ceil((from + viewport) / ROW_PITCH) + overscan),
  ];
}

/** Indeks yang dirender: rentang terlihat + baris yang harus tetap hidup (mis. sedang fokus). */
export function renderedIndexes([start, end]: readonly [number, number], keep: number): number[] {
  const list = Array.from({ length: end - start }, (_, i) => start + i);
  if (keep >= 0 && keep < start) list.unshift(keep);
  if (keep >= 0 && keep >= end) list.push(keep);
  return list;
}
