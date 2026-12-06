import { type BitmapFont, laidGlyphs } from "@andornaut/game-kit/runtime/text/bitmapFont";

// Full-size rendered ink, relative to the web font's line box, in CSS pixels.
export function graphicsTextInk(font: BitmapFont, pixel: number, text: string) {
  const glyphs = [...text].flatMap((char) => {
    const glyph = font.glyphs.get(char);
    return glyph === undefined || glyph.height === 0 ? [] : [glyph];
  });
  const columns = laidGlyphs(font, pixel, text).flatMap(({ ink }) => (ink === null ? [] : [ink]));
  const left = columns.length === 0 ? 0 : Math.min(...columns.map((ink) => ink.left));
  return {
    bottom: Math.max(0, ...glyphs.map((glyph) => glyph.yOffset + glyph.height)) * pixel,
    left,
    top: Math.min(...glyphs.map((glyph) => glyph.yOffset)) * pixel,
    width: Math.max(0, ...columns.map((ink) => ink.right)) - left,
  };
}

type Ink = ReturnType<typeof graphicsTextInk>;

// The copy underline ends one page-foot clearance above the actions. Three independent
// full-size lines share the same visible gap and centre across the footer.
export function graphicsFooterPlacement(
  context: {
    readonly bottom: number;
    readonly foot: number;
    readonly gap: number;
    readonly target: number;
    readonly underline: number;
    readonly width: number;
  },
  ink: { readonly build: Ink; readonly copy: Ink; readonly summary: Ink },
) {
  const copyBottom = context.bottom - context.foot - context.underline;
  const copyTop = copyBottom - ink.copy.bottom + ink.copy.top;
  const summaryBottom = copyTop - context.gap;
  const summaryTop = summaryBottom - ink.summary.bottom + ink.summary.top;
  const buildTop = summaryTop - context.gap - ink.build.bottom + ink.build.top;
  return {
    build: {
      left: (context.width - ink.build.width) / 2 - ink.build.left,
      top: buildTop - ink.build.top,
    },
    copy: {
      left: (context.width - ink.copy.width) / 2 - ink.copy.left,
      top: copyBottom - ink.copy.bottom,
    },
    copyTarget: { height: context.target, top: context.bottom - context.target },
    summary: {
      left: (context.width - ink.summary.width) / 2 - ink.summary.left,
      top: summaryTop - ink.summary.top,
    },
  };
}
