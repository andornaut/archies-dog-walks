import { domArtUrl } from "../../assets/files/index.ts";
import { domArtPath } from "../../assets/index.ts";
import { loadedSheet, type SheetFrame, sheetTagFrames } from "../../ui/dom/index.ts";
import { loopFrame } from "../index.ts";

// Native pictures use the authored tags and the scene clock used by the yard's feedback.
export function nativeFrames() {
  return (key: string, tag: string, reduced: boolean, now: number): SheetFrame | undefined => {
    const json = loadedSheet(domArtUrl(domArtPath("sheet", key, "json")));
    if (json === undefined) {
      return undefined;
    }
    const frames = sheetTagFrames(json).get(tag) ?? [];
    return frames[
      loopFrame(
        reduced,
        frames.map(({ duration }) => duration),
        now,
      )
    ];
  };
}
