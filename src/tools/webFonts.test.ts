import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

import { describe, expect, it } from "vitest";

import { readBitmapFont } from "./fontFile.ts";

// The HTML interface lays its web fonts' text out by the bitmap fonts' glyphs
// (src/ui/dom/pixelLine.ts), and the canvas's fit checks hold for its text, so each web font must
// be its bitmap font: the same characters, advances, kerning and line, at 128 font units a pixel.

const UNITS_PER_PIXEL = 128;

// wawoff2's decoder, a CommonJS module without types: a WOFF2 file's bytes to its TrueType font's.
const decompress = createRequire(import.meta.url)("wawoff2/decompress.js") as (
  file: Uint8Array,
) => Promise<Uint8Array>;

// The decoder returns a view of memory its next call reuses, so decodes run one at a time and
// each copies its font out before the next starts.
let decoding: Promise<unknown> = Promise.resolve();

// A WOFF2 file's tables, from the TrueType font it decodes to.
async function woff2Tables(file: Uint8Array): Promise<Map<string, DataView>> {
  const tag = (bytes: Uint8Array, at: number) => String.fromCharCode(...bytes.subarray(at, at + 4));
  if (tag(file, 0) !== "wOF2") {
    throw new Error(`not a WOFF2 file: ${tag(file, 0)}`);
  }
  const decoded = decoding.then(async () => new Uint8Array(await decompress(file)));
  decoding = decoded.catch(() => undefined);
  const font = await decoded;
  const view = new DataView(font.buffer);
  const tables = new Map<string, DataView>();
  for (let i = 0; i < view.getUint16(4); i++) {
    const at = 12 + i * 16;
    tables.set(
      tag(font, at),
      new DataView(font.buffer, view.getUint32(at + 8), view.getUint32(at + 12)),
    );
  }
  return tables;
}

function table(tables: Map<string, DataView>, name: string): DataView {
  const found = tables.get(name);
  if (found === undefined) {
    throw new Error(`no ${name} table`);
  }
  return found;
}

// The glyph id of each character a format 4 cmap subtable maps.
function cmapGlyphs(cmap: DataView): Map<string, number> {
  const records = cmap.getUint16(2);
  let at = -1;
  for (let i = 0; i < records && at < 0; i++) {
    const offset = cmap.getUint32(4 + i * 8 + 4);
    if (cmap.getUint16(offset) === 4) {
      at = offset;
    }
  }
  expect(at).toBeGreaterThanOrEqual(0);
  const segments = cmap.getUint16(at + 6) / 2;
  const ends = at + 14;
  const starts = ends + segments * 2 + 2;
  const deltas = starts + segments * 2;
  const ranges = deltas + segments * 2;
  const glyphs = new Map<string, number>();
  for (let s = 0; s < segments; s++) {
    const end = cmap.getUint16(ends + s * 2);
    const delta = cmap.getInt16(deltas + s * 2);
    const range = cmap.getUint16(ranges + s * 2);
    for (let code = cmap.getUint16(starts + s * 2); code <= end && code !== 0xffff; code++) {
      const start = cmap.getUint16(starts + s * 2);
      const id =
        range === 0
          ? (code + delta) & 0xffff
          : cmap.getUint16(ranges + s * 2 + range + (code - start) * 2);
      if (id !== 0) {
        glyphs.set(String.fromCodePoint(code), id);
      }
    }
  }
  return glyphs;
}

function advances(hhea: DataView, hmtx: DataView): (id: number) => number {
  const metrics = hhea.getUint16(34);
  return (id) => hmtx.getUint16(Math.min(id, metrics - 1) * 4);
}

// A version 0 kern table's format 0 pairs, keyed by the two glyph ids.
function kernPairs(kern: DataView | undefined): Map<string, number> {
  const pairs = new Map<string, number>();
  if (kern === undefined) {
    return pairs;
  }
  const count = kern.getUint16(10);
  for (let i = 0; i < count; i++) {
    const at = 18 + i * 6;
    pairs.set(`${kern.getUint16(at)}:${kern.getUint16(at + 2)}`, kern.getInt16(at + 4));
  }
  return pairs;
}

const KEYS = ["font-body", "font-display", "font-title"];
const TABLES = new Map(
  await Promise.all(
    KEYS.map(async (key) => {
      const file = readFileSync(new URL(`../../public/art/fonts/${key}.woff2`, import.meta.url));
      return [key, await woff2Tables(file)] as const;
    }),
  ),
);

describe.each(KEYS)("%s.woff2", (key) => {
  const tables = TABLES.get(key) ?? new Map<string, DataView>();
  const bitmap = readBitmapFont(key);
  const glyphs = cmapGlyphs(table(tables, "cmap"));
  const hhea = table(tables, "hhea");

  it("maps exactly the bitmap font's characters, each at its advance", () => {
    expect([...glyphs.keys()].sort()).toEqual([...bitmap.glyphs.keys()].sort());
    const advance = advances(hhea, table(tables, "hmtx"));
    for (const [char, glyph] of bitmap.glyphs) {
      expect(advance(glyphs.get(char) ?? 0), char).toBe(glyph.advance * UNITS_PER_PIXEL);
    }
  });

  it("keeps the bitmap font's line, baseline and pixel grid", () => {
    expect(table(tables, "head").getUint16(18)).toBe(8 * UNITS_PER_PIXEL);
    expect(hhea.getInt16(4)).toBe((bitmap.baseline ?? 0) * UNITS_PER_PIXEL);
    expect(hhea.getInt16(6)).toBe(-(bitmap.lineHeight - (bitmap.baseline ?? 0)) * UNITS_PER_PIXEL);
    expect(hhea.getInt16(8)).toBe(0);
  });

  it("kerns the bitmap font's pairs, and no others", () => {
    const id = (char: string) => glyphs.get(char) ?? 0;
    const expected = new Map(
      [...bitmap.kernings].map(([pair, amount]) => {
        const [first = "", second = ""] = [...pair];
        return [`${id(first)}:${id(second)}`, amount * UNITS_PER_PIXEL];
      }),
    );
    expect(kernPairs(tables.get("kern"))).toEqual(expected);
  });
});
