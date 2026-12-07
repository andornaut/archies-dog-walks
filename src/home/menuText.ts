import type { FieldTable } from "@andornaut/game-kit/runtime/lines";

// Flat fields for fillLine callers; the recursive table also validates nested summaries.
export const STATS_TEXT_FIELDS = {
  badgeLine: ["line"],
  badgeProgress: ["have", "need"],
  earnedCount: ["earned", "total"],
  timesFiredBy: ["count", "owner"],
} as const satisfies FieldTable;

// The {name}s each menu text line may use, by group; a line left out uses none. A line is
// filled with fillLine using its flat group or STATS_TEXT_FIELDS for the mixed stats group.
export const MENU_TEXT_FIELDS = {
  celebration: { titleMany: ["count"] },
  cheats: { add: ["cash"], applyDebuff: ["debuff"], grantUpgrade: ["upgrade"] },
  common: { closeTitled: ["title"] },
  end: { firedYou: ["owner"] },
  help: { pageCount: ["n", "total"] },
  pause: { note: ["cash", "kept"], noteAll: ["cash"] },
  settings: { volume: ["percent"] },
  stats: {
    ...STATS_TEXT_FIELDS,
    dogSummary: {
      fired: ["count"],
      neighbourhoods: { one: ["count"], other: ["count"] },
      walks: { one: ["count"], other: ["count"] },
    },
    walkSummary: {
      dogsWalked: { one: ["count"], other: ["count"] },
      outcomes: { finished: ["count"], noDogs: ["count"], wentHome: ["count"] },
      started: { one: ["count"], other: ["count"] },
    },
  },
} as const satisfies FieldTable;
