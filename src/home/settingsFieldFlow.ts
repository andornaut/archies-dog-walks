import { formRowsGeometry } from "@andornaut/game-kit/runtime/ui/formRow";

// A field is measured from the shared visible label/control top. Icons may rise above it.
export interface SettingsFieldInk {
  readonly headerBottom: number;
  readonly icon?: { readonly top: number; readonly bottom: number };
  readonly note?: {
    readonly top: number;
    readonly bottom: number;
    readonly labelBottom: number;
    readonly gap: number;
  };
  readonly slider?: { readonly gap: number; readonly height: number };
}

// Opaque idle-frame rows in the 16px authored icons, confirmed against the asset contract.
export const SETTINGS_ICON_INK: Readonly<
  Record<string, { readonly top: number; readonly bottom: number }>
> = {
  "icon-effects-panel": { bottom: 14, top: 2 },
  "icon-fps-counter-panel": { bottom: 14, top: 3 },
  "icon-motion-panel": { bottom: 13, top: 3 },
  "icon-music-panel": { bottom: 15, top: 2 },
  "icon-sound-panel": { bottom: 15, top: 1 },
};

// The same flow runs in logical pixels for the scene and in device pixels for native paint.
// Dividers bisect equal clear space between painted unions; targets borrow that space without
// changing paint. A final target may extend below its ink, within the available viewport.
export function settingsFieldFlow(
  context: {
    readonly height: number;
    readonly minimumTarget: number;
    readonly clearance: number;
    readonly stroke: number;
    readonly width: number;
  },
  fields: readonly SettingsFieldInk[],
) {
  const groups = fields.map((field) => {
    const top = Math.min(0, field.icon?.top ?? 0);
    const knob =
      field.slider === undefined
        ? undefined
        : Math.max(field.headerBottom, field.icon?.bottom ?? 0) + field.slider.gap;
    const note =
      field.note === undefined
        ? undefined
        : field.note.labelBottom + field.note.gap - field.note.top;
    const bottom = Math.max(
      field.headerBottom,
      field.icon?.bottom ?? 0,
      knob === undefined ? 0 : knob + field.slider!.height,
      note === undefined ? 0 : note + field.note!.bottom,
    );
    return {
      header: -top,
      height: bottom - top,
      knob: knob === undefined ? undefined : knob - top,
      note: note === undefined ? undefined : note - top,
    };
  });
  const place = (clearance: number) => {
    const band = 2 * clearance + context.stroke;
    let next = 0;
    const paint = groups.map((group) => {
      const top = next;
      next += group.height + band;
      return { ...group, bottom: top + group.height, top };
    });
    let hitTop = 0;
    let targetsFit = true;
    const rows = paint.map((group, i) => {
      const following = paint[i + 1];
      const ideal =
        following === undefined ? group.bottom : Math.floor((group.bottom + following.top) / 2);
      const hitBottom = Math.max(hitTop + context.minimumTarget, group.bottom, ideal);
      const row = {
        header: group.top + group.header,
        hitBottom,
        hitTop,
        knob: group.knob === undefined ? undefined : group.top + group.knob,
        note: group.note === undefined ? undefined : group.top + group.note,
        paintBottom: group.bottom,
        paintTop: group.top,
      };
      targetsFit &&= following === undefined || hitBottom <= following.top;
      hitTop = hitBottom;
      return row;
    });
    // The game allocates disjoint enlarged targets; the Kit places measured fields and the
    // centred divider once. Native callers already measure in device pixels, so this is identity.
    if (!targetsFit) {
      return { height: rows.at(-1)?.hitBottom ?? 0, rows, separators: [], targetsFit };
    }
    const geometry = formRowsGeometry(
      {
        columnGap: 0,
        height: 0,
        spacing: { dividerThickness: context.stroke, pairGap: 0, rowGap: band },
        value: { track: context.width },
      },
      {
        rows: rows.map((row) => ({
          height: row.hitBottom - row.hitTop,
          painted: { bottom: row.paintBottom - row.hitTop, top: row.paintTop - row.hitTop },
        })),
        width: context.width,
      },
    );
    return {
      height: geometry.list.height,
      rows: rows.map((row, i) => {
        const placed = geometry.rows[i]!.row;
        const shift = placed.y - row.hitTop;
        return {
          header: row.header + shift,
          hitBottom: placed.y + placed.height,
          hitTop: placed.y,
          knob: row.knob === undefined ? undefined : row.knob + shift,
          note: row.note === undefined ? undefined : row.note + shift,
          paintBottom: row.paintBottom + shift,
          paintTop: row.paintTop + shift,
        };
      }),
      separators: geometry.rows.flatMap(({ dividerBefore }) =>
        dividerBefore === undefined ? [] : [dividerBefore.y],
      ),
      targetsFit,
    };
  };
  // Reduce every divider's clearance together when space is tight. Impossible copy keeps the
  // page's established overflow path; neither paint nor targets are clipped or shrunk.
  let fallback = place(context.clearance);
  for (let clearance = context.clearance; clearance >= 0; clearance -= 1) {
    const flow = place(clearance);
    if (flow.targetsFit) {
      fallback = flow;
      if (flow.height <= context.height) {
        return flow;
      }
    }
  }
  if (!fallback.targetsFit) {
    fallback = place(Math.max(context.clearance, context.minimumTarget));
  }
  return fallback;
}
