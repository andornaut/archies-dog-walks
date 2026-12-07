import { fillLine, fillNames } from "@andornaut/game-kit/runtime/lines";
import { keysOf } from "@andornaut/game-kit/runtime/records";

import type { DogId } from "../data/ids.ts";
import type { GameData } from "../data/index.ts";
import { dollarText } from "../presentation/index.ts";
import {
  type DogStats,
  type Owned,
  type SaveStats,
  statsPage,
  ZERO_DOG_STATS,
} from "../save/index.ts";
import { MENU_TEXT_FIELDS } from "./menuText.ts";

interface DogStatsRow extends DogStats {
  readonly dog: DogId;
  readonly name: string;
}

// One row per dog the player owns or has walked, in roster order.
export function dogRows(
  data: Pick<GameData, "dogs">,
  owned: Pick<Owned, "dogs">,
  stats: SaveStats,
): DogStatsRow[] {
  return keysOf(data.dogs).flatMap((dog) => {
    const walked = stats.dogs[dog];
    if (walked === undefined && !owned.dogs.includes(dog)) {
      return [];
    }
    return [
      {
        dog,
        name: data.dogs[dog].name,
        ...(walked ?? ZERO_DOG_STATS),
      },
    ];
  });
}

// A summary clause retains its count and noun as one wrapping unit where it fits.
function countPhrase(
  words: { readonly one: string; readonly other: string },
  count: number,
): string {
  return fillNames(count === 1 ? words.one : words.other, { count: String(count) });
}

export function dogSummary(data: Pick<GameData, "menuText">, dog: DogStats): readonly string[] {
  const words = data.menuText.stats.dogSummary;
  return [
    countPhrase(words.walks, dog.walks),
    countPhrase(words.neighbourhoods, dog.zonesFinished),
    fillNames(words.fired, { count: String(dog.timesFired) }),
  ];
}

export interface WalkSummary {
  readonly heading?: string;
  readonly label?: string;
  readonly clauses: readonly string[];
}

// Six compact groups retain every saved figure and every best-walk and firing-owner name.
export function walkSummaries(
  data: Pick<GameData, "dogs" | "menuText">,
  stats: SaveStats,
): readonly WalkSummary[] {
  const text = data.menuText.stats;
  const page = statsPage(stats);
  const count = String(page.timesFired);
  const timesFired =
    page.mostFiredBy === null
      ? count
      : fillLine(MENU_TEXT_FIELDS.stats, text, "timesFiredBy", {
          count,
          owner: data.dogs[page.mostFiredBy].owner.name,
        });
  return [
    {
      clauses: [
        countPhrase(text.walkSummary.started, page.runsPlayed),
        countPhrase(text.walkSummary.dogsWalked, page.dogsWalked),
      ],
      heading: text.sections.overall,
    },
    { clauses: [dollarText(page.lifetimeCents)], label: text.overall.lifetime },
    { clauses: [String(page.bestZoneFinished)], label: text.overall.bestZone },
    { clauses: [timesFired], label: text.overall.timesFired },
    {
      clauses: [
        dollarText(page.bestRunCents),
        `${text.overall.bestRunZones}: ${String(page.bestRunZones)}`,
        ...(page.bestRunDogs.length === 0
          ? []
          : [
              `${text.overall.bestRunDogs}: ${page.bestRunDogs
                .map((dog) => data.dogs[dog].name)
                .join(", ")}`,
            ]),
      ],
      heading: text.overall.bestRun,
    },
    {
      clauses: [
        fillNames(text.walkSummary.outcomes.finished, { count: String(page.runs.finished) }),
        fillNames(text.walkSummary.outcomes.wentHome, { count: String(page.runs.wentHome) }),
        fillNames(text.walkSummary.outcomes.noDogs, { count: String(page.runs.noDogs) }),
      ],
      heading: text.sections.runs,
    },
  ];
}
