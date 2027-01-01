import type { BitmapFont } from "@andornaut/game-kit/runtime/text/bitmapFont";
import { fittingText } from "@andornaut/game-kit/runtime/text/textFit";
import { FORM_ROW_MIN_TARGET_CSS_PX } from "@andornaut/game-kit/runtime/ui/formRow";

import { ICON_LABEL_GAP, MIN_PRESS } from "../../data/index.ts";
import {
  SETTINGS_FIELD_CLEARANCE,
  SETTINGS_ICON_INK,
  SETTINGS_NOTE_GAP,
  SETTINGS_ROW,
  SETTINGS_SWITCH_GAP,
  settingsFieldFlow,
  type SettingsView,
} from "../../home/index.ts";
import { shownText } from "../../ui/dom/index.ts";
import {
  artPixel,
  deviceX,
  deviceY,
  type DomScale,
  exactDeviceY,
  fontPixel,
  gridX,
  gridY,
  lineInk,
  ROW_TARGET_CLEARANCE,
  wholeArtPixels,
} from "../../ui/index.ts";

// Measure the same intrinsic flow in the native renderer's actual font and art pixels.
export function placeSettingsFields(
  context: {
    readonly fonts: Readonly<Record<"body" | "title", BitmapFont>>;
    readonly scale: DomScale;
  },
  view: SettingsView,
): SettingsView {
  const { fonts, scale } = context;
  const unit = scale.unit * scale.dpr;
  const top = gridY(scale, view.rowsViewport.y);
  const logical = (y: number) => (top + y - exactDeviceY(scale, 0)) / unit;
  const iconSize = wholeArtPixels(scale, deviceY(scale, SETTINGS_ROW.icon.size));
  const gap = deviceY(scale, SETTINGS_SWITCH_GAP);
  const stroke = artPixel(scale);
  const textInk = (text: SettingsView["rows"][number]["texts"][number]) => {
    const font = fonts[text.font];
    const pixel = fontPixel(scale, text.scale);
    const lines = text.lines.map((line, i) => {
      const ink = lineInk(font, shownText(text.font, line), pixel);
      return {
        bottom: ink.bottom + i * font.lineHeight * pixel,
        top: ink.top + i * font.lineHeight * pixel,
      };
    });
    return {
      bottom: Math.max(...lines.map((line) => line.bottom)),
      top: Math.min(...lines.map((line) => line.top)),
    };
  };
  const rows = view.rows.map((row) => {
    const note = row.texts.find((text) => text.font === "body");
    if (note === undefined || row.switch === undefined) {
      return row;
    }
    const pixel = fontPixel(scale, note.scale);
    const statePixel = fontPixel(scale, row.texts[0]!.scale);
    const stateWidth = Math.max(
      ...row.switch.words.map((word) => {
        const ink = lineInk(fonts.title, shownText("title", word), statePixel);
        return ink.right - ink.left;
      }),
    );
    const room =
      gridX(scale, row.rect.x + row.rect.width - SETTINGS_ROW.pad) -
      deviceX(scale, note.x) -
      stateWidth -
      deviceX(scale, ICON_LABEL_GAP);
    const lines = fittingText(
      { lines: SETTINGS_ROW.note.lines, scale: pixel },
      (_style, line) => {
        const ink = lineInk(fonts.body, shownText("body", line), pixel);
        return ink.right - ink.left;
      },
      room,
      row.description,
    ).lines;
    return { ...row, texts: row.texts.map((text) => (text === note ? { ...text, lines } : text)) };
  });
  const measured = rows.map((row) => {
    const label = textInk(row.texts[0]!);
    const opaque = row.icon === undefined ? undefined : SETTINGS_ICON_INK[row.icon.key];
    const alpha =
      opaque === undefined
        ? undefined
        : {
            bottom: Math.round((opaque.bottom * iconSize) / 16),
            top: Math.round((opaque.top * iconSize) / 16),
          };
    const iconTop = 0;
    const icon =
      alpha === undefined
        ? undefined
        : { bottom: iconTop + alpha.bottom - alpha.top, top: iconTop };
    const note = row.texts.find((text) => text.font === "body");
    const state = row.texts.find((text) => text.anchor === "inkRight")!;
    const stateInk = textInk(state);
    return {
      alpha,
      field: {
        headerBottom:
          row.kind === "switch"
            ? SETTINGS_ROW.switch.height * artPixel(scale) + gap + stateInk.bottom - stateInk.top
            : Math.max(label.bottom - label.top, stateInk.bottom - stateInk.top),
        ...(icon === undefined ? {} : { icon }),
        ...(note === undefined
          ? {}
          : {
              note: {
                ...textInk(note),
                gap: deviceY(scale, SETTINGS_NOTE_GAP),
                labelBottom: label.bottom - label.top,
              },
            }),
        ...(row.kind === "slider"
          ? {
              slider: {
                gap: deviceY(scale, ICON_LABEL_GAP),
                height: SETTINGS_ROW.track.knobHeight * artPixel(scale),
              },
            }
          : {}),
      },
      iconTop,
      label,
      stateInk,
    };
  });
  const flow = settingsFieldFlow(
    {
      clearance: deviceY(scale, SETTINGS_FIELD_CLEARANCE),
      head: deviceY(scale, ROW_TARGET_CLEARANCE),
      height: gridY(scale, view.rowsViewport.y + view.rowsViewport.height) - top,
      // Whole logical target boundaries must still leave at least MIN_PRESS after rounding.
      minimumTarget: Math.ceil(
        Math.max((MIN_PRESS + 1) * scale.unit, FORM_ROW_MIN_TARGET_CSS_PX) * scale.dpr,
      ),
      stroke,
      width:
        gridX(scale, view.rowsViewport.x + view.rowsViewport.width) -
        gridX(scale, view.rowsViewport.x),
    },
    measured.map(({ field }) => field),
  );
  return {
    ...view,
    rows: rows.map((row, i) => {
      const at = flow.rows[i]!;
      const measure = measured[i]!;
      const y = view.rowsViewport.y + Math.round(at.hitTop / unit);
      const bottom = view.rowsViewport.y + Math.round(at.hitBottom / unit);
      return {
        ...row,
        headerY: logical(at.header),
        paint: { bottom: logical(at.paintBottom), top: logical(at.paintTop) },
        rect: { ...row.rect, height: bottom - y, y },
        ...(at.knob === undefined ? {} : { knobY: logical(at.knob) }),
        ...(row.icon === undefined
          ? {}
          : {
              icon: {
                ...row.icon,
                y: logical(at.header + measure.iconTop - (measure.alpha?.top ?? 0)),
              },
            }),
        texts: row.texts.map((text, index) => ({
          ...text,
          capTop: logical(
            text.font === "body"
              ? at.note!
              : index === 0
                ? at.header - measure.label.top
                : row.kind === "switch"
                  ? at.header +
                    SETTINGS_ROW.switch.height * artPixel(scale) +
                    gap -
                    measure.stateInk.top
                  : at.header - measure.stateInk.top,
          ),
        })),
      };
    }),
    rowsContentHeight: Math.ceil(flow.height / unit),
    separators: view.separators.map((line, i) => ({ ...line, y: logical(flow.separators[i]!) })),
  };
}
