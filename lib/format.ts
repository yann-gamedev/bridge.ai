/** Format angka gaya Indonesia: 412 · 12,4K · 1,2M. */
export function formatCompact(n: number): string {
  const abs = Math.abs(n);
  const fmt = (v: number, suffix: string) =>
    `${v.toLocaleString("id-ID", { maximumFractionDigits: 1 })}${suffix}`;
  if (abs >= 1_000_000) return fmt(Math.round(n / 100_000) / 10, "M");
  if (abs >= 10_000) return fmt(Math.round(n / 100) / 10, "K");
  return n.toLocaleString("id-ID");
}

/** 412 tok */
export function formatTokens(n: number): string {
  return `${formatCompact(n)} tok`;
}

/** 1820 ms → "1,8 dtk" */
export function formatDuration(ms: number): string {
  return `${(ms / 1000).toLocaleString("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} dtk`;
}
