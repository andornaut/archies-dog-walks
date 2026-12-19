import { describe, expect, it } from "vitest";

import { NEXT_WALK_OFF } from "../cheats/cheats.ts";
import { cheatsView } from "../cheats/cheatsView.ts";
import { gameData } from "../data/index.ts";
import { HELP_LAYOUT } from "../help/helpLayout.ts";
import { fontFileMetrics, gameFont, inkWidth } from "../testing/fontInk.ts";
import { lineInk } from "../ui/lineInk.ts";
import { modalTitleInk } from "../ui/modal/titleRole.ts";
import type { PanelMeasure, PanelText } from "../ui/modal/types.ts";
import { panelTitle } from "../ui/modal/view.ts";
import { PAGE_LAYOUT, PAGE_TITLE_ROW, stackRows } from "../ui/pageLayout.ts";
import { TEXT_SCALE } from "../ui/textFit.ts";
import { settingsLayout } from "./settings.ts";
import { SETTING_ROWS } from "./settingsView.ts";
import { SHOP_TABS } from "./shop.ts";
import { SHOP_LAYOUT } from "./shopLayout.ts";
import { shopPageView } from "./shopPageView.ts";
import { STATS_LAYOUT, STATS_TABS } from "./statsLayout.ts";

// Art's frameless page table (art/layout.md): the Pet shop and Logbook page edge to edge under the
// top bar, and Back at one place on all three pages.
const BACK = { height: 48, width: 128, x: 116, y: 500 };
const { list, row, tab } = SHOP_LAYOUT;

it.each([
  ["the page", SHOP_LAYOUT.panel, { height: 520, width: 360, x: 0, y: 40 }],
  ["the Logbook's page", STATS_LAYOUT.panel, SHOP_LAYOUT.panel],
  ["the heading's capitals' top", SHOP_LAYOUT.title.capTop, 64],
  ["the tabs", [tab.x, tab.span, tab.y, tab.height, tab.drawY], [8, 344, 95, 48, 105]],
  ["the list", list.rect, { height: 348, width: 342, x: 0, y: 144 }],
  ["the rows and tabs", [row.x, row.width, tab.span], [8, 330, 344]],
  ["the scroll track", [PAGE_LAYOUT.scrollbar.x, PAGE_LAYOUT.scrollbar.trackWidth], [344, 8]],
  ["the Logbook's columns", [STATS_LAYOUT.rows.left, STATS_LAYOUT.rows.right], [8, 338]],
  ["Back", PAGE_LAYOUT.back, BACK],
  ["the Pet shop's and Logbook's Back", SHOP_LAYOUT.back, BACK],
  ["Help's Back", HELP_LAYOUT.footer, BACK],
])("places %s", (_name, actual, expected) => {
  expect(actual).toEqual(expected);
});

describe("stackRows", () => {
  // Each row as tall as its height, gap under the one before; the tap targets are the rows.
  const spec = { gap: 8, width: 316, x: 16, y: 138 };
  it.each<[string, number[], number[]]>([
    ["one row", [36], [138]],
    ["rows of mixed heights", [36, 56, 40], [138, 182, 246]],
  ])("lays out %s gap apart from the top", (_, heights, tops) => {
    const rects = stackRows(spec, heights);
    expect(rects).toEqual(
      heights.map((height, i) => ({ height, width: spec.width, x: spec.x, y: tops[i] })),
    );
  });
});

// Every titled page leaves one gap from its title's lowest ink to its first content's visible top:
// the Pet shop's and Logbook's tab faces, Settings' first field and Cheats' first row's ink. Help
// has no title row; its topic title sits under its picture.
describe("the gap under a page's title", () => {
  const MEASURE: PanelMeasure = {
    body: fontFileMetrics("font-body"),
    inkWidth: (font, label) =>
      inkWidth(
        `font-${font}`,
        { scale: TEXT_SCALE },
        font === "title" ? label.toUpperCase() : label,
      ),
    title: fontFileMetrics("font-title"),
    titleInk: (line) => modalTitleInk(gameFont("font-title"), line),
    wrapNote: (_width, text) => [text],
  };
  const { homeText, menuText } = gameData;
  const titleInkBottom = (lines: readonly PanelText[]) =>
    Math.max(
      ...lines.map(
        ({ capTop, text }) => capTop + modalTitleInk(gameFont("font-title"), text).bottom,
      ),
    );
  const tabbed = (title: string, labels: readonly string[]) => {
    const page = shopPageView(MEASURE, {
      tabs: labels.map((label, i) => ({ label, open: i === 0 })),
      title,
    });
    return { content: Math.min(...page.tabs.map(({ face }) => face.y)), title: page.title };
  };
  const settings = settingsLayout(
    MEASURE,
    SETTING_ROWS.map((row) =>
      row.kind === "slider"
        ? { icon: row.icon, kind: "slider" }
        : { icon: row.icon, kind: row.kind, noteLines: row.note === undefined ? 0 : 1 },
    ),
  );
  const cheats = cheatsView(
    MEASURE,
    { data: gameData, words: menuText },
    { canResetSave: false, next: NEXT_WALK_OFF, walk: undefined },
  );
  const [cheatsLabel] = cheats.rows[0]!.texts;
  const pages: [string, { content: number; title: readonly PanelText[] }][] = [
    [
      "Cheats",
      {
        content:
          cheatsLabel!.capTop +
          lineInk(gameFont("font-title"), cheatsLabel!.text.toUpperCase()).top,
        title: cheats.page.title,
      },
    ],
    [
      "Logbook",
      tabbed(
        menuText.stats.title,
        STATS_TABS.map((tab) => menuText.stats.tabs[tab]),
      ),
    ],
    [
      "Pet shop",
      tabbed(
        homeText.shop.title,
        SHOP_TABS.map((tab) => homeText.shop.tabs[tab]),
      ),
    ],
    [
      "Settings",
      {
        content: settings.rows[0]!.paint.top,
        title: panelTitle(
          MEASURE,
          PAGE_LAYOUT.rect,
          PAGE_TITLE_ROW.y,
          menuText.settings.title,
          true,
        ),
      },
    ],
  ];
  it.each(pages)("starts the %s page's content at the shared content top", (_, page) => {
    expect(page.content).toBe(PAGE_LAYOUT.contentTop);
    expect(page.content - titleInkBottom(page.title)).toBe(
      PAGE_LAYOUT.contentTop - (PAGE_TITLE_ROW.y + PAGE_TITLE_ROW.height),
    );
  });
});
