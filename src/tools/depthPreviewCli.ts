// npm run art:depth-preview -- <key> [zone] --out <dir> [--frames]
// Draws a road sprite as the game draws it at a sweep of distances on each zone's road (or one
// zone's, by id or art id): the walk's projection, depthDraw's choice of art step and scale,
// the road raster and the backdrop band over the far road. Writes a contact sheet into the
// requested directory and prints the selected steps and scales. With --frames, also writes
// each full road view under its zone's art id.
import { mkdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";

import { decodePng } from "@andornaut/art-kit/build/png";
import {
  clone,
  crop,
  fill,
  filledImage,
  paste,
  resizeNearest,
  type Rgba,
} from "@andornaut/art-kit/build/raster";
import { blankImage, type RgbaImage } from "@andornaut/art-kit/build/rgbaImage";
import { itemAt } from "@andornaut/game-kit/runtime/arrays";
import { hexColour } from "@andornaut/game-kit/runtime/colour";

import { type AssetManifest, backdropKey, depthVariantKey, roadTileKey } from "../assets/index.ts";
import { gameData, LANE_COUNT, SCREEN_CONFIG, type Zone } from "../data/index.ts";
import { laneCentreXs, ROAD_CAMERA, SCALE_STEPS, SCREEN_LAYOUT } from "../layout/index.ts";
import {
  drawRoad,
  type PixelImage,
  type RoadLook,
  roadLook,
  roadRaster,
  solidStrip,
  STRIP,
} from "../road/index.ts";
import { walkProjection } from "../runner/index.ts";
import { GLYPH_HEIGHT } from "../ui/index.ts";
import { ART_DIR, ART_MANIFEST, generateArtManifest, measureAnchor } from "./artManifest.ts";
import { encodePng, spriteSource } from "./atlas/index.ts";
import {
  depthPreviewArgs,
  drawText,
  type PreviewArt,
  sweepDistances,
  sweepRow,
} from "./depthPreview.ts";
import { nodeArtFiles } from "./files.ts";
import { helpRequested, USAGE_EXIT_CODE } from "./usage.ts";

const PUBLIC_ART = `public/${ART_DIR}`;
const SWEEP_COUNT = 12;
const CELL = { height: 96, width: 112 };
const LABEL_HEIGHT = 2 * (GLYPH_HEIGHT + 3) + 2;
const SHEET_SCALE = 2;
const BACKGROUND: Rgba = [0x18, 0x14, 0x25, 0xff];
const DOG_ROW: Rgba = [0x26, 0x2b, 0x44, 0xff];
const INK: Rgba = [0xff, 0xff, 0xff, 0xff];
const DIM: Rgba = [0x8b, 0x9b, 0xb4, 0xff];

const USAGE = "npm run art:depth-preview -- <key> [zone] --out <dir> [--frames]";

if (helpRequested(USAGE, process.argv.slice(2))) {
  process.exit(0);
}
const args = depthPreviewArgs(process.argv.slice(2));
if (args === null) {
  process.stderr.write(`${USAGE}\n`);
  process.exit(USAGE_EXIT_CODE);
}
const { frames, key, out, zone: zoneArg } = args;

const root = process.cwd();
const artFiles = nodeArtFiles(join(root, PUBLIC_ART));
const manifest: AssetManifest = await generateArtManifest(artFiles);
const sprites = new Map(manifest.sprites.map((entry) => [entry.key, entry]));
const images = new Map(manifest.images.map((entry) => [entry.key, entry]));

async function readImage(path: string): Promise<RgbaImage> {
  return decodePng(await artFiles.read(path));
}

// An art step's frame 0 and feet line: a sprite's from its sheet, an image's whole.
async function previewArt(artKey: string): Promise<PreviewArt | null> {
  const sprite = sprites.get(artKey);
  if (sprite !== undefined) {
    const [image, sheet] = await Promise.all([
      readImage(sprite.png),
      artFiles.read(sprite.json).then((bytes) => JSON.parse(new TextDecoder().decode(bytes))),
    ]);
    const frame = itemAt(spriteSource(artKey, sprite.png, sheet).frames, 0).from;
    const { feetY } = sprite.anchor ?? measureAnchor(image, sheet, artKey);
    return {
      feetY,
      height: frame.height,
      image: crop(frame, image),
      key: artKey,
      width: frame.width,
    };
  }
  const entry = images.get(artKey);
  if (entry === undefined) {
    return null;
  }
  const image = await readImage(entry.png);
  return { feetY: image.height, height: image.height, image, key: artKey, width: image.width };
}

const arts = (
  await Promise.all(SCALE_STEPS.map(async (step) => previewArt(depthVariantKey(key, step) ?? key)))
).filter((art) => art !== null);
if (arts[0]?.key !== key) {
  process.stderr.write(`${key} is not a sprite or image in ${PUBLIC_ART}/${ART_MANIFEST}\n`);
  process.exit(1);
}

const zones = gameData.world.zones.filter(
  (zone) => zoneArg === undefined || zone.id === zoneArg || zone.art === zoneArg,
);
if (zones.length === 0) {
  const known = gameData.world.zones.map((zone) => `${zone.id} (${zone.art})`);
  process.stderr.write(`no zone ${zoneArg}: one of ${known.join(", ")}\n`);
  process.exit(1);
}

const layout = SCREEN_LAYOUT;
const { backdrop, dogRow, rasterView, road } = layout;
const projection = walkProjection(ROAD_CAMERA, road);
const laneX = itemAt(laneCentreXs(LANE_COUNT, road), Math.floor(LANE_COUNT / 2));
const distances = sweepDistances(arts, projection, SWEEP_COUNT);
const rows = distances.map((distance) => sweepRow(arts, projection, laneX, distance));
// The view runs from the band's top to the screen's bottom, full width.
const viewTop = backdrop.y;
const viewHeight = SCREEN_CONFIG.height - viewTop;

function pixelImage(image: RgbaImage): PixelImage {
  const copy = new Uint8Array(image.data);
  return { height: image.height, pixels: new Uint32Array(copy.buffer), width: image.width };
}

// The zone's road as the run screen draws it, in the two layers road sprites go between:
// under them the road, and over them the backdrop band, the road's junction and approach rows
// over the band, and the card row.
async function zoneLayers(zone: Zone): Promise<{ over: RgbaImage; under: RgbaImage }> {
  const under = filledImage(DOG_ROW, SCREEN_CONFIG.width, viewHeight);
  const tile = images.get(roadTileKey(zone));
  const tileImage = tile === undefined ? null : await readImage(tile.png);
  const strip =
    tileImage?.width === STRIP.width && tileImage.height === STRIP.height
      ? pixelImage(tileImage)
      : solidStrip(hexColour(zone.roadColour));
  const look = roadLook(zone.id as RoadLook["zone"], strip);
  const raster = roadRaster(projection, layout.approach.y, rasterView);
  const pixels = new Uint32Array(rasterView.width * rasterView.height);
  const frame = { current: look, scroll: 0, transition: null, zoneStart: 0 };
  drawRoad(raster, frame, pixels);
  const drawn: RgbaImage = {
    data: new Uint8Array(pixels.buffer),
    height: rasterView.height,
    width: rasterView.width,
  };
  const at = { x: rasterView.x, y: rasterView.y - viewTop };
  paste({ at, mask: "alpha" }, drawn, under);

  const over = blankImage(SCREEN_CONFIG.width, viewHeight);
  const band = images.get(backdropKey(zone));
  if (band !== undefined) {
    paste({ at: { x: backdrop.x, y: 0 }, mask: "alpha" }, await readImage(band.png), over);
  }
  const approach = crop({ height: raster.approachRows, width: drawn.width, x: 0, y: 0 }, drawn);
  paste({ at, mask: "alpha" }, approach, over);
  fill({ rect: { ...dogRow, y: dogRow.y - viewTop } }, DOG_ROW, over);
  return { over, under };
}

function format(value: number): string {
  return value.toFixed(2).replace(/^0/, "");
}

const outDir = resolve(root, out);
const sheetWidth = zones.length * CELL.width + (zones.length + 1) * 4;
const headerHeight = GLYPH_HEIGHT + 6;
const sheetHeight = headerHeight + rows.length * (CELL.height + LABEL_HEIGHT + 4) + 4;
const sheet = filledImage(BACKGROUND, sheetWidth, sheetHeight);

process.stdout.write(`${key}: steps ${arts.map((art) => art.key).join(", ")}\n`);
process.stdout.write("distance  projected  art            scale  drawn   feet y\n");
for (const { distance, drawn, feetY, projected, rect } of rows) {
  process.stdout.write(
    `${String(distance).padStart(8)}  ${projected.toFixed(3).padStart(9)}  ${drawn.key.padEnd(13)}  ` +
      `${drawn.scale.toFixed(3)}  ${`${rect.width}x${rect.height}`.padEnd(6)}  ${feetY}\n`,
  );
}

await mkdir(outDir, { recursive: true });
await Promise.all(
  zones.map(async (zone, column) => {
    const { over, under } = await zoneLayers(zone);
    const zoneDir = frames ? join(outDir, zone.art) : null;
    if (zoneDir !== null) {
      await mkdir(zoneDir, { recursive: true });
    }
    const x = 4 + column * (CELL.width + 4);
    drawText(INK, zone.art, { x, y: 3 }, sheet);
    await Promise.all(
      rows.map(async ({ distance, drawn, projected, rect }, i) => {
        const view = clone(under);
        const art = arts.find((candidate) => candidate.key === drawn.key) ?? itemAt(arts, 0);
        const scaled = resizeNearest(rect.width, rect.height, art.image);
        paste({ at: { x: rect.x, y: rect.y - viewTop }, mask: "alpha" }, scaled, view);
        paste({ at: { x: 0, y: 0 }, mask: "alpha" }, over, view);
        if (zoneDir !== null) {
          await writeFile(
            join(zoneDir, `d${String(distance).padStart(4, "0")}.png`),
            encodePng(view),
          );
        }
        const cellRect = {
          ...CELL,
          x: Math.round(rect.x + rect.width / 2 - CELL.width / 2),
          y: rect.y + rect.height - viewTop + 12 - CELL.height,
        };
        const cell = crop(cellRect, view);
        const y = headerHeight + i * (CELL.height + LABEL_HEIGHT + 4);
        paste({ at: { x, y }, mask: "alpha" }, cell, sheet);
        const step = drawn.key === key ? "1X" : drawn.key.slice(key.length + 1);
        drawText(
          INK,
          `D ${distance}  P ${format(projected)}`,
          { x, y: y + CELL.height + 2 },
          sheet,
        );
        drawText(
          DIM,
          `ART ${step}  S ${format(drawn.scale)}  ${rect.width}X${rect.height}`,
          { x, y: y + CELL.height + GLYPH_HEIGHT + 5 },
          sheet,
        );
      }),
    );
  }),
);

const upscaled = resizeNearest(SHEET_SCALE * sheet.width, SHEET_SCALE * sheet.height, sheet);
await writeFile(join(outDir, "contact-sheet.png"), encodePng(upscaled));
process.stdout.write(`wrote ${outDir}\n`);
