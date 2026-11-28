export const THEMES = ["system", "light", "dark"] as const;
export type Theme = (typeof THEMES)[number];

export const THEME_KEY = "bridge-theme";
const DARK_QUERY = "(prefers-color-scheme: dark)";

export function parseTheme(value: unknown): Theme {
  return THEMES.find((theme) => theme === value) ?? "system";
}

export function isDark(theme: Theme, systemDark: boolean): boolean {
  return theme === "dark" || (theme === "system" && systemDark);
}

/**
 * Dijalankan inline di <head> sebelum paint supaya tidak ada kedipan tema.
 * Juga menyimak perubahan tema sistem dan perubahan dari tab lain.
 */
export const THEME_SCRIPT = `(function(){var m=matchMedia("${DARK_QUERY}");function a(){var t=null;try{t=localStorage.getItem("${THEME_KEY}")}catch(e){}document.documentElement.classList.toggle("dark",t==="dark"||(t!=="light"&&m.matches))}a();m.addEventListener("change",a);addEventListener("storage",a)})()`;

const listeners = new Set<() => void>();

export function readTheme(): Theme {
  try {
    return parseTheme(localStorage.getItem(THEME_KEY));
  } catch {
    return "system";
  }
}

export function saveTheme(theme: Theme) {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Penyimpanan diblokir: tema berlaku sampai halaman dimuat ulang.
  }
  document.documentElement.classList.toggle("dark", isDark(theme, matchMedia(DARK_QUERY).matches));
  listeners.forEach((notify) => notify());
}

export function subscribeTheme(notify: () => void) {
  listeners.add(notify);
  window.addEventListener("storage", notify);
  return () => {
    listeners.delete(notify);
    window.removeEventListener("storage", notify);
  };
}
