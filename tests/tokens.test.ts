import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const root = join(__dirname, "..");
const design = readFileSync(join(root, "DESIGN.md"), "utf8");
const css = readFileSync(join(root, "app/globals.css"), "utf8");

const norm = (v: string) => v.replace(/\s+/g, "").toLowerCase().replace(/(^|[,(])0\./g, "$1.");

/** Ambil blok CSS pertama yang diawali `selector {`. */
function block(selector: string): Map<string, string> {
  const start = css.indexOf(`${selector} {`);
  const body = css.slice(start, css.indexOf("\n}", start));
  const vars = new Map<string, string>();
  for (const m of body.matchAll(/(--[\w-]+):\s*([^;]+);/g)) vars.set(m[1], norm(m[2]));
  return vars;
}

/** Baris tabel warna DESIGN.md §2: | `--a` / `--b` | `#x` / `#y` | … | */
function designColors(): [string, string][] {
  const section = design.slice(design.indexOf("### Warna"), design.indexOf("### Tipografi"));
  const out: [string, string][] = [];
  for (const line of section.split("\n")) {
    const cells = line.split("|").map((c) => c.trim());
    if (!cells[1]?.startsWith("`--")) continue;
    const names = [...cells[1].matchAll(/`(--[\w-]+)`/g)].map((m) => m[1]);
    const values = [...cells[2].matchAll(/`([^`]+)`/g)].map((m) => m[1]);
    names.forEach((n, i) => out.push([n, values[i]]));
  }
  return out;
}

describe("design tokens", () => {
  const light = block(":root");

  it.each(designColors())("%s = %s", (name, value) => {
    expect(light.get(name)).toBe(norm(value));
  });

  it("dark mode memuat override DESIGN.md", () => {
    const dark = block(".dark");
    const line = design.split("\n").find((l) => l.startsWith("**Dark mode**")) ?? "";
    const pairs = [...line.matchAll(/`(--[\w-]+) (#[0-9A-Fa-f]{6})`/g)];
    expect(pairs.length).toBeGreaterThan(0);
    for (const [, name, value] of pairs) expect(dark.get(name)).toBe(norm(value));
  });
});
