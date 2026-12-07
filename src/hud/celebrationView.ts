import type { Point, Rect } from "@andornaut/game-kit/runtime/rect";
import type { FittedText } from "@andornaut/game-kit/runtime/text/textFit";

import { ZONE_CELEBRATION_ART } from "../assets/index.ts";
import { ICON_LABEL_GAP, SLICES } from "../data/index.ts";
import type {
  DetailArt,
  DetailArtSize,
  DetailInkMeasure,
  DetailMeasure,
  DetailText,
} from "../home/index.ts";
import {
  iconBesideLabel,
  type InkRows,
  MODAL,
  PALETTE,
  type PanelButton,
  panelButton,
  TEXT_SCALE,
} from "../ui/index.ts";
import {
  CELEBRATION_LAYOUT as LAYOUT,
  greetingLineTops,
  infoItems,
  laidInfoLine,
  newWalkerRows,
  zoneDoneRows,
} from "./celebrationLayout.ts";
import type { CelebrationText, LinePart } from "./zoneCelebration.ts";

// The zone celebration's plate or bubble, its text, art and button, laid out as one view both
// renderers draw: the canvas's (ZoneCelebrationScene) and the HTML interface's
// (src/hud/dom/celebration.ts). The headline, the starburst, the walker and the confetti stay on
// the canvas. Every rect and text origin is in game pixels.

// What the view measures with: a detail card's measures, and the greeting fitted on the body
// font (GREETING_FIT).
export interface CelebrationMeasure extends DetailInkMeasure {
  readonly artInk: (key: string) => InkRows | undefined;
  readonly fitGreeting: (text: string) => FittedText;
  readonly subtitleInk: (text: string) => InkRows;
}

// A nine-slice frame by its key: the earnings plate's ui-panel or the greeting's ui-quip.
export interface CelebrationFrame {
  readonly key: "ui-panel" | "ui-quip";
  readonly rect: Rect;
}

// Tan dots step pixels apart along row y, dots of them centred between the frame's sides inset
// pixels in, the first at fromX.
export interface DottedRule {
  readonly dots: number;
  readonly fromX: number;
  readonly inset: number;
  readonly step: number;
  readonly y: number;
}

// A line of text and icons centred on centreX: each item at x on the canvas, and gap pixels
// after the one before it.
export interface CentredRow {
  readonly centreX: number;
  readonly items: readonly (
    | { readonly art: DetailArt; readonly gap: number }
    | { readonly gap: number; readonly text: DetailText }
  )[];
}

export interface ZoneCelebrationView {
  readonly actors: { readonly burst: Point; readonly feetY: number };
  // Over the frame: the bubble's tail, its top-left whole pixels from the bubble's.
  readonly art: readonly DetailArt[];
  readonly button: PanelButton;
  readonly frame: CelebrationFrame;
  // The info lines.
  readonly rows: readonly CentredRow[];
  readonly rule: DottedRule | undefined;
  readonly texts: readonly DetailText[];
}

// ui-quip-tail-up, its bottom row over the bubble's top rim.
const TAIL_KEY = ZONE_CELEBRATION_ART.tailUp;

// A text whose font line's top is at top, at scale, its capitals' top.
function capTopAt(measure: DetailMeasure, top: number, scale: number): number {
  return top + measure.body.capTop * scale;
}

// The screen pixels a line of body text takes across at scale, as the canvas bounds a label.
function lineWidth(measure: DetailMeasure, line: string, scale: number): number {
  return (measure.bodyWidth([line]) / TEXT_SCALE) * scale;
}

// The button's label ink, with its key number's and the gap between them where the key number
// shows.
function actionInk(measure: DetailMeasure, keyed: { gap: number } | undefined, label: string) {
  const ink = measure.inkWidth("title", label);
  return keyed === undefined ? ink : ink + measure.inkWidth("title", "1") + keyed.gap;
}

// The version's primary button over place, key 1 in its left end where keyed.
function action(
  measure: DetailMeasure,
  keyed: { gap: number } | undefined,
  place: Rect,
  label: string,
): PanelButton {
  const button = panelButton(measure, place, true, label);
  if (keyed === undefined) {
    return button;
  }
  // The key number's ink and the label's, gap apart, centred together on the face.
  const key = measure.inkWidth("title", "1");
  const ink = measure.inkWidth("title", label);
  const left = Math.round(place.x + place.width / 2 - (key + keyed.gap + ink) / 2);
  return {
    ...button,
    key: { ...button.text, centre: "ink", centreX: left + key / 2, text: "1" },
    text: { ...button.text, centre: "ink", centreX: left + key + keyed.gap + ink / 2 },
  };
}

// The zone's earnings on a cream plate, the amounts in forest, over its button.
function zoneDoneView(
  measure: DetailMeasure,
  keyed: { gap: number } | undefined,
  text: Extract<CelebrationText, { kind: "zoneDone" }>,
): ZoneCelebrationView {
  const line = text.earnings.map((part) => part.text).join("");
  const rows = zoneDoneRows(measure.body, actionInk(measure, keyed, text.button));
  // The amounts in forest, on one line centred on the screen.
  const earnings: DetailText = {
    align: "centre",
    backing: rows.plate,
    capTop: capTopAt(measure, rows.earningsY, TEXT_SCALE),
    colour: PALETTE.plum,
    lines: [line],
    spans: text.earnings.map((part) => ({
      colour: part.kind === "money" ? PALETTE.forest : PALETTE.plum,
      text: part.text,
    })),
    x: LAYOUT.centreX,
  };
  return {
    actors: { burst: LAYOUT.zoneDone.burst, feetY: LAYOUT.zoneDone.feetY },
    art: [],
    button: action(measure, keyed, rows.button, text.button),
    frame: { key: "ui-panel", rect: rows.plate },
    rows: [],
    rule: undefined,
    texts: [earnings],
  };
}

// An info line, centred: each word after its icon, if its art is loaded; the gaps from the
// layout.
function infoLine(
  measure: DetailMeasure,
  row: { y: number },
  parts: readonly LinePart[],
): CentredRow {
  // Each item and the screen pixels it takes across, its art's size for an icon.
  const items = infoItems(parts).flatMap(
    (item): { item: typeof item; size?: DetailArtSize; width: number }[] => {
      if (item.kind === "text") {
        return [{ item, width: lineWidth(measure, item.text, TEXT_SCALE) }];
      }
      const size = measure.art(item.icon);
      return size === undefined ? [] : [{ item, size, width: size.width }];
    },
  );
  const laid = laidInfoLine(
    (item) => items.find((each) => each.item === item)?.width ?? 0,
    items.map(({ item }) => item),
  );
  const left = Math.round(LAYOUT.centreX - laid.width / 2);
  return {
    centreX: LAYOUT.centreX,
    items: items.flatMap(({ item, size, width }, i): CentredRow["items"][number][] => {
      const x = left + (laid.xs[i] ?? 0);
      const gap = i === 0 ? 0 : x - left - ((laid.xs[i - 1] ?? 0) + (items[i - 1]?.width ?? 0));
      const capTop = capTopAt(measure, row.y, TEXT_SCALE);
      if (item.kind === "text") {
        return [{ gap, text: { capTop, colour: PALETTE.plum, lines: [item.text], x } }];
      }
      // On its word's capitals, its art cell ICON_LABEL_GAP before the word's ink.
      const at = iconBesideLabel({
        capHeight: measure.body.capHeight * TEXT_SCALE,
        capTop,
        inkLeft: x + width + ICON_LABEL_GAP,
      });
      return size === undefined ? [] : [{ art: { key: item.icon, scale: 1, size, ...at }, gap }];
    }),
  };
}

function infoInk(measure: CelebrationMeasure, row: CentredRow): InkRows {
  const parts = row.items.map((item) => {
    if ("art" in item) {
      const { key, size, y } = item.art;
      const ink = measure.artInk(key);
      return { bottom: y + (ink?.bottom ?? size.height), top: y + (ink?.top ?? 0) };
    }
    const { capTop, lines } = item.text;
    const ink = measure.bodyInk(lines[0]!);
    return { bottom: capTop + ink.bottom, top: capTop + ink.top };
  });
  return parts.length === 0
    ? { bottom: 0, top: 0 }
    : {
        bottom: Math.max(...parts.map(({ bottom }) => bottom)),
        top: Math.min(...parts.map(({ top }) => top)),
      };
}

// The walker's line in a speech bubble whose tail points up at them, a dotted rule, and their
// agility over their perk under it, the bubble sized to its lines, over its button.
function newWalkerView(
  measure: CelebrationMeasure,
  keyed: { gap: number } | undefined,
  text: Extract<CelebrationText, { kind: "newWalker" }>,
): ZoneCelebrationView {
  const fitted = measure.fitGreeting(text.greeting);
  const { lines, style } = fitted;
  const tops = greetingLineTops(measure.body, style.scale, lines.length);
  const greetingCaps = tops.map((top) => capTopAt(measure, top, style.scale));
  const greetingBottom = Math.max(
    LAYOUT.newWalker.greeting.top,
    ...lines.map(
      (line, i) => greetingCaps[i]! + (measure.bodyInk(line).bottom * style.scale) / TEXT_SCALE,
    ),
  );
  const contentRows = text.info.map((parts) => infoLine(measure, { y: 0 }, parts));
  const subtitle = measure.subtitleInk(text.subtitle);
  const subtitleBottom = LAYOUT.subtitleInkTop + subtitle.bottom - subtitle.top;
  const rows = newWalkerRows(measure.body, {
    actionInk: actionInk(measure, keyed, text.button),
    burstMinY: subtitleBottom + MODAL.gap - (measure.artInk(ZONE_CELEBRATION_ART.burst)?.top ?? 0),
    greetingBottom,
    info: contentRows.map((row) => infoInk(measure, row)),
  });
  const { bubble } = rows;
  const offset = rows.greeting.top - LAYOUT.newWalker.greeting.top;
  const tailSize = measure.art(TAIL_KEY);
  // The tail's place counts from the bubble's corner, so it overlaps the bubble's rim as drawn.
  const art: DetailArt[] =
    tailSize === undefined
      ? []
      : [
          {
            // Its middle on the walker's, as the canvas draws it at tail.x, within the bubble's
            // straight top edge.
            aim: {
              centreX: LAYOUT.newWalker.tail.x + tailSize.width / 2,
              edge: bubble,
              inset: { left: SLICES["ui-quip"].left, right: SLICES["ui-quip"].right },
            },
            holder: { x: bubble.x, y: bubble.y },
            key: TAIL_KEY,
            scale: 1,
            size: tailSize,
            ...rows.tail,
          },
        ];
  // Each line centred on the screen, as a label with originX 0.5 at centreX.
  const texts: DetailText[] = lines.map((line, i) => ({
    align: "centre",
    capTop: greetingCaps[i]! + offset,
    colour: PALETTE.plum,
    lines: [line],
    scale: style.scale,
    x: Math.round(LAYOUT.centreX),
  }));
  const infoRows = contentRows.map((row, index) => {
    const y = rows.info[index]!.y;
    return {
      ...row,
      items: row.items.map((item) =>
        "art" in item
          ? { ...item, art: { ...item.art, y: item.art.y + y } }
          : { ...item, text: { ...item.text, capTop: item.text.capTop + y } },
      ),
    };
  });
  // As many dots as fit from rule.fromX to rule.toX, centred there.
  const { rule } = rows;
  const dots = Math.floor((rule.toX - rule.fromX) / rule.step) + 1;
  const spare = rule.toX - rule.fromX - (dots - 1) * rule.step;
  return {
    actors: { burst: rows.burst, feetY: rows.feetY },
    art,
    button: action(measure, keyed, rows.button, text.button),
    frame: { key: "ui-quip", rect: bubble },
    rows: infoRows,
    rule: {
      dots,
      fromX: rule.fromX + Math.floor(spare / 2),
      inset: rule.fromX - bubble.x,
      step: rule.step,
      y: rule.y,
    },
    texts,
  };
}

// The celebration's view: keyed where the button shows key 1 in its left end, gap from its
// label.
export function zoneCelebrationView(
  measure: CelebrationMeasure,
  keyed: { gap: number } | undefined,
  text: CelebrationText,
): ZoneCelebrationView {
  return text.kind === "zoneDone"
    ? zoneDoneView(measure, keyed, text)
    : newWalkerView(measure, keyed, text);
}
