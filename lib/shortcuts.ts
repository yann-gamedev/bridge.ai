type KeyLike = Pick<KeyboardEvent, "key" | "metaKey" | "ctrlKey" | "altKey" | "shiftKey">;

/** Aksi shortcut ⌘/Ctrl; angka = indeks provider (0–8). AltGr (Ctrl+Alt) diabaikan. */
export function matchShortcut(e: KeyLike): "search" | "new" | "inspector" | number | null {
  if (!(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey) return null;
  const key = e.key.toLowerCase();
  if (key === "k") return "search";
  if (key === "n") return "new";
  if (key === ".") return "inspector";
  return /^[1-9]$/.test(key) ? Number(key) - 1 : null;
}
