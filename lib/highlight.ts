import type { HighlighterGeneric, ThemedToken } from "shiki";

/**
 * Syntax highlight Shiki (klien). Tema memakai CSS variables `--shiki-*` yang
 * dipetakan ke token DESIGN.md di app/globals.css, jadi tidak ada warna
 * hardcoded di komponen. Shiki dan grammar bahasa dimuat lazy saat dibutuhkan.
 */

const THEME = "bridge";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Highlighter = HighlighterGeneric<any, any>;

let highlighter: Promise<Highlighter> | null = null;

function getHighlighter(): Promise<Highlighter> {
  highlighter ??= import("shiki").then(({ createHighlighter, createCssVariablesTheme, createJavaScriptRegexEngine }) =>
    createHighlighter({
      themes: [createCssVariablesTheme({ name: THEME, variablePrefix: "--shiki-", fontStyle: true })],
      langs: [],
      // Engine JS: tanpa WebAssembly, cukup untuk grammar umum.
      engine: createJavaScriptRegexEngine({ forgiving: true }),
    }),
  );
  return highlighter;
}

export type HighlightedLine = ThemedToken[];

/** Token per baris, atau null bila bahasa tidak dikenal Shiki. */
export async function highlight(code: string, language: string | undefined): Promise<HighlightedLine[] | null> {
  if (!language) return null;
  const lang = language.toLowerCase();
  const [{ bundledLanguages }, h] = await Promise.all([import("shiki"), getHighlighter()]);
  if (!(lang in bundledLanguages)) return null;
  if (!h.getLoadedLanguages().includes(lang)) {
    await h.loadLanguage(lang as keyof typeof bundledLanguages);
  }
  return h.codeToTokens(code, { lang, theme: THEME }).tokens;
}
