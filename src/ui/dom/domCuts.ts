import { cutFrameSkin, type FrameSkin } from "@andornaut/game-kit/runtime/web/ui/dom/buttonSkin";
import { cutFrame } from "@andornaut/game-kit/runtime/web/ui/dom/sheetFrames";

import { domArtPath } from "../../assets/index.ts";
import type { DomArtSource } from "./artElements.ts";
import { decodeDomImage } from "./decodedImages.ts";
import { type DomSheetJson, sheetFrame } from "./sheetFrames.ts";

// Art cut from its DOM sheet into files of its own, as blob: URLs, for CSS that draws whole files:
// the stylesheet's art (DOM_STYLE_ART), a fill CSS repeats and a control's per-state frames. Each
// cut lasts for the page; a failed one is cut again on the next request.

const cuts = new Map<string, Promise<string>>();
const skins = new Map<string, Promise<FrameSkin>>();

// The URL of a key's sheet's JSON, without the fragment that names the key.
const sheetJsonUrl = (source: DomArtSource, kind: "image" | "sheet", key: string) =>
  source.artUrl(domArtPath(kind, key, "json")).replace(/#.*$/, "");

// A key's whole image as its own file showed it, cut from its sheet: an image, or a sprite
// sheet's every frame.
export function cutDomArt(
  doc: Document,
  source: DomArtSource,
  kind: "image" | "sheet",
  key: string,
): Promise<string> {
  const url = source.artUrl(domArtPath(kind, key, "png"));
  const id = `${url}#${key}`;
  let cut = cuts.get(id);
  if (cut === undefined) {
    cut = Promise.all([
      source.loadSheet(sheetJsonUrl(source, kind, key)),
      decodeDomImage(doc, url),
    ]).then(([json, image]) => {
      const rect = (json as DomSheetJson).keys[key]?.rect;
      if (rect === undefined) {
        throw new Error(`The DOM sheet has no ${key}`);
      }
      const [x, y, width, height] = rect;
      return cutFrame(doc, image, { height, width, x, y });
    });
    cut.catch(() => cuts.delete(id));
    cuts.set(id, cut);
  }
  return cut;
}

// Frames of DOM sprite sheets as one Game Kit frame skin (cutFrameSkin), for CSS that draws a
// whole file per state: each named frame one frame of a key's sheet by its tag (its first frame
// where the sheet has no such tag), cut into a file of its own and set as --<name>-image. A set
// fails whole when any of its frames fails to load or cut. Each set lasts for the page; a failed
// one is cut again on the next request.
export function cutDomFrames(
  doc: Document,
  source: DomArtSource,
  frames: readonly (readonly [name: string, key: string, tag: string])[],
): Promise<FrameSkin> {
  const sheets = frames.map(([name, key, tag]) => ({
    json: source.artUrl(domArtPath("sheet", key, "json")),
    name,
    png: source.artUrl(domArtPath("sheet", key, "png")),
    tag,
  }));
  const id = JSON.stringify(sheets);
  let skin = skins.get(id);
  if (skin === undefined) {
    skin = Promise.all(
      sheets.map(async ({ json, name, png, tag }) => {
        const [sheet, image] = await Promise.all([
          source.loadSheet(json),
          decodeDomImage(doc, png),
        ]);
        const { height, width, x, y } = sheetFrame(sheet, tag);
        return { name, rect: { height, width, x, y }, source: image };
      }),
    ).then((parts) => cutFrameSkin(doc, {}, parts));
    skin.catch(() => skins.delete(id));
    skins.set(id, skin);
  }
  return skin;
}
