import palette from "../../shared/palette.json" with { type: "json" };

// The house palette as art writes it (shared/palette.json, from art/tools/pixel.ts): every
// colour by name, as RGB.

export const PALETTE_COLOURS: ReadonlyMap<string, number> = new Map(
  Object.entries(palette).map(([name, { hex }]) => [name, Number.parseInt(hex, 16)]),
);

// The colour a palette name names; an unknown name throws, so a typo in art's tables fails
// on load.
export function paletteColour(name: string): number {
  const colour = PALETTE_COLOURS.get(name);
  if (colour === undefined) {
    throw new Error(`No palette colour named ${name}`);
  }
  return colour;
}
