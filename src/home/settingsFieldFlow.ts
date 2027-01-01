import {
  fitFormRowTargets,
  formRowsGeometry,
  type FormRowTargets,
} from "@andornaut/game-kit/runtime/ui/formRow";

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
    // The first target's room over its paint, within height.
    readonly head: number;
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
  const place = (targets: FormRowTargets) => {
    const band = targets.gap;
    let hitTop = 0;
    const rows = targets.rows.map((target, i) => {
      const group = groups[i]!;
      // formRowTargets gives every row its painted field.
      const painted = target.painted!;
      const paintTop = hitTop + painted.top;
      const row = {
        header: paintTop + group.header,
        hitBottom: hitTop + target.height,
        hitTop,
        knob: group.knob === undefined ? undefined : paintTop + group.knob,
        note: group.note === undefined ? undefined : paintTop + group.note,
        paintBottom: hitTop + painted.bottom,
        paintTop,
      };
      hitTop = row.hitBottom;
      return row;
    });
    const targetsFit = targets.fits;
    // The game allocates disjoint enlarged targets; the Kit places measured fields and the
    // centred divider once. Native callers already measure in device pixels, so this is identity.
    if (!targetsFit) {
      return { height: rows.at(-1)?.hitBottom ?? 0, rows, separators: [], targetsFit };
    }
    const geometry = formRowsGeometry(
      { rows: targets.rows, width: context.width },
      {
        columnGap: 0,
        height: 0,
        spacing: { dividerThickness: context.stroke, pairGap: 0, rowGap: band },
        value: { track: context.width },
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
  // Reduce every divider's clearance together, both sides of it, when space is tight. Where no
  // clearance lets the targets fit, the gap is the larger of the preferred one and minimumTarget,
  // and the page's established overflow path scrolls; neither paint nor targets are clipped or
  // shrunk.
  const flow = place(
    fitFormRowTargets(
      {
        minimum: context.stroke,
        minimumTarget: context.minimumTarget,
        preferred: 2 * context.clearance + context.stroke,
        room: context.height - context.head,
        step: 2,
      },
      groups.map((group) => group.height),
    ),
  );
  const { head } = context;
  return {
    ...flow,
    height: flow.height + head,
    rows: flow.rows.map((row, i) => ({
      header: row.header + head,
      hitBottom: row.hitBottom + head,
      hitTop: i === 0 ? row.hitTop : row.hitTop + head,
      knob: row.knob === undefined ? undefined : row.knob + head,
      note: row.note === undefined ? undefined : row.note + head,
      paintBottom: row.paintBottom + head,
      paintTop: row.paintTop + head,
    })),
    separators: flow.separators.map((y) => y + head),
  };
}
