import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/** Audit kontras DESIGN.md §8: teks ≥ 4.5:1 di mode terang dan gelap. */
const css = readFileSync(join(__dirname, "..", "app/globals.css"), "utf8");

function block(selector: string): Record<string, string> {
  const start = css.indexOf(`${selector} {`);
  const body = css.slice(start, css.indexOf("\n}", start));
  return Object.fromEntries([...body.matchAll(/--([\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
}

type Color = [r: number, g: number, b: number, a: number];
type Layer = string | [token: string, alpha: number];

const light = block(":root");
const themes = { terang: light, gelap: { ...light, ...block(".dark") } };

function color(theme: Record<string, string>, layer: Layer): Color {
  const [name, alpha] = typeof layer === "string" ? [layer, 1] : layer;
  let value = theme[name];
  for (let ref; (ref = /^var\(--([\w-]+)\)$/.exec(value)); ) value = theme[ref[1]];
  if (value.startsWith("#")) {
    const n = Number.parseInt(value.slice(1), 16);
    return [n >> 16, (n >> 8) & 255, n & 255, alpha];
  }
  const [r, g, b, a = 1] = value.match(/[\d.]+/g)!.map(Number);
  return [r, g, b, a * alpha];
}

/** Tumpuk lapisan dari bawah ke atas. */
function blend(theme: Record<string, string>, layers: Layer[]): Color {
  return layers.map((l) => color(theme, l)).reduce(([r, g, b], [r2, g2, b2, a]) => {
    const mix = (under: number, over: number) => under * (1 - a) + over * a;
    return [mix(r, r2), mix(g, g2), mix(b, b2), 1];
  });
}

function luminance([r, g, b]: Color): number {
  const [x, y, z] = [r, g, b].map((v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * x + 0.7152 * y + 0.0722 * z;
}

function contrast(theme: Record<string, string>, text: Layer, background: Layer[]): number {
  const [hi, lo] = [luminance(blend(theme, background)), luminance(blend(theme, [...background, text]))]
    .sort((a, b) => b - a);
  return (hi + 0.05) / (lo + 0.05);
}

/** Pasangan teks × latar yang benar-benar dipakai komponen. */
const pairs: [text: string, background: Layer[]][] = [
  ...["bg", "bg-sidebar", "bg-inspector"].flatMap((bg): [string, Layer[]][] => [
    ["text", [bg]],
    ["text-secondary", [bg]],
    ["link", [bg]],
    ["danger", [bg]],
    ["warning", [bg]],
    ["text-segment-off", [bg, "fill-tertiary"]],
    ["text", [bg, "fill-tertiary"]],
  ]),
  ["text", ["bg-sidebar", "selected"]],
  ["text-segment-off", ["bg-sidebar", "selected"]],
  ["text-segment-off", ["bg-sidebar", "hover"]],
  ["text-secondary", ["bg", "hover"]],
  ["danger", ["bg", "hover"]],
  ["link", ["bg-sidebar", "hover"]],
  ["link", ["bg", "hover"]],
  ["text-segment-off", ["bg"]],
  ["text-on-accent", ["bubble"]],
  ["bg", ["text"]],
  ["success-text", ["success-bg"]],
  ["danger", ["bg", "fill-tertiary"]],
  ["link", ["bg", ["accent", 0.1]]],
  ...Object.keys(light).filter((name) => name.startsWith("shiki-token")).map((name): [string, Layer[]] => [name, ["bg-sidebar"]]),
  ["shiki-foreground", ["shiki-background"]],
];

describe.each(Object.entries(themes))("kontras mode %s", (_, theme) => {
  it.each(pairs.map(([text, bg]) => [text, bg.map(String).join(" + "), bg] as const))("%s di %s", (text, _label, bg) => {
    expect(contrast(theme, text, bg)).toBeGreaterThanOrEqual(4.5);
  });
});
