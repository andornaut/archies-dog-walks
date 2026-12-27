import { wrapWords } from "@andornaut/game-kit/runtime/lines";
import { arrangeActions } from "@andornaut/game-kit/runtime/ui/actionGroup";
import { UPDATE_OFFER_TEXT } from "@andornaut/game-kit/runtime/web/pwa/updateOfferText";
import { beforeEach, expect, it, vi } from "vitest";

import { gameData, MODAL_WIDTHS } from "../data/index.ts";
import { ordinaryBadgeModalLayout } from "../hud/celebrationLayout.ts";
import { HOME_QUESTION_ANSWERS, QUIT_QUESTION_ANSWERS } from "../hud/pauseMenu.ts";
import { questionPanelView } from "../hud/questionPanelView.ts";
import { SCREEN_LAYOUT } from "../layout/screen.ts";
import { fontFileMetrics, gameFont, inkWidth } from "../testing/fontInk.ts";
import { newPlayerSave } from "../testing/saves.ts";
import { bodyLineInk } from "../ui/dom/pixelLine.ts";
import { modalActionWidth, type ModalFamily } from "../ui/modal/layout.ts";
import { modalTitleInk } from "../ui/modal/titleRole.ts";
import { modalCardView } from "../ui/modal/view.ts";
import { navigationMenuWidth, PAUSE_MENU_ITEMS, pauseMenuItemLabel } from "../ui/navigationMenu.ts";
import { plainMarks } from "../ui/pixelFont.ts";
import { cents } from "../units.ts";
import { CELEBRATION_PANEL } from "./badgesView.ts";
import { gearDetail } from "./details/detail.ts";
import { detailCardView, type DetailInkMeasure } from "./details/detailCardView.ts";
import { updateModalLayout } from "./homeLayout.ts";

vi.mock("@andornaut/game-kit/runtime/ui/actionGroup", async (original) => {
  const kit = await original<typeof import("@andornaut/game-kit/runtime/ui/actionGroup")>();
  return { ...kit, arrangeActions: vi.fn(kit.arrangeActions) };
});

const wrap = (room: number, text: string) =>
  wrapWords((line) => inkWidth("font-body", { scale: 2 }, plainMarks(line)), room, text);
const measure: DetailInkMeasure = {
  art: () => undefined,
  body: fontFileMetrics("font-body"),
  bodyInk: (line) => bodyLineInk(gameFont("font-body"), line),
  bodyWidth: (lines) =>
    Math.max(0, ...lines.map((line) => inkWidth("font-body", { scale: 2 }, plainMarks(line)))),
  hasTag: () => false,
  inkWidth: (font, text) => inkWidth(`font-${font}`, { scale: 2 }, plainMarks(text)),
  title: fontFileMetrics("font-title"),
  titleInk: (text) => modalTitleInk(gameFont("font-title"), text),
  wrapBody: wrap,
  wrapNote: wrap,
};
const { screen } = SCREEN_LAYOUT;
const question = (
  title: string,
  labels: readonly string[],
  sizing: { readonly family?: ModalFamily; readonly panelWidth?: number } = {},
) =>
  questionPanelView(measure, screen, { ...sizing, labels, note: [], sentenceLines: false, title });
const { backExit, quit } = gameData.homeText;
const home = gameData.runText.homeQuestion;
const reset = gameData.menuText.cheats.reset;
const update = gameData.homeText.update;
const gear = gearDetail(
  gameData,
  newPlayerSave.owned,
  cents(0),
  newPlayerSave.lastLoadout,
  "runningShoes",
);
const purchase = gameData.homeText.shop;

beforeEach(() => {
  vi.mocked(arrangeActions).mockClear();
});

// Every footer row is the kit's footer arrangement; the call that places the shown actions takes
// its family's alignment: Medium centres at any count, Large keeps auto.
it.each([
  {
    align: "centre",
    name: "Quit?",
    render: () =>
      question(
        quit.title,
        QUIT_QUESTION_ANSWERS.map((answer) => backExit[answer]),
      ),
  },
  {
    align: "centre",
    name: "Home question",
    render: () =>
      question(
        home.title,
        HOME_QUESTION_ANSWERS.map((answer) => home[answer]),
      ),
  },
  {
    align: "centre",
    name: "pause menu stack",
    render: () =>
      question(
        gameData.menuText.pause.title,
        PAUSE_MENU_ITEMS.map((item) => pauseMenuItemLabel(gameData, item)),
        { panelWidth: navigationMenuWidth(gameData, measure, screen.width) },
      ),
  },
  {
    align: "centre",
    name: "update notice",
    render: () => {
      const width = (text: string) => measure.inkWidth("title", text);
      const layout = updateModalLayout(screen, {
        action: width(update.button),
        cancel: width(UPDATE_OFFER_TEXT.cancel),
        title: width(update.title),
      });
      modalCardView(measure, "medium", layout.panel, update.title, [
        { label: UPDATE_OFFER_TEXT.cancel, primary: false, rect: layout.cancel },
        { label: update.button, primary: true, rect: layout.button },
      ]);
    },
  },
  {
    align: "centre",
    name: "Medium detail purchase",
    render: () =>
      expect(
        detailCardView(gameData, measure, screen, {
          card: gear,
          kind: "gear",
          picture: { key: "missing-test-icon", scale: 1 },
          purchase: { buy: purchase.confirmBuy, cancel: purchase.confirmCancel },
        }).card.panel.width,
      ).toBe(MODAL_WIDTHS.medium),
  },
  {
    align: "auto",
    name: "Large Reset save?",
    render: () => question(reset.title, [reset.cancel, reset.confirm], { family: "large" }),
  },
  {
    align: "auto",
    name: "Large badge celebration",
    render: () =>
      ordinaryBadgeModalLayout(screen, {
        buttonWidth: modalActionWidth(measure.inkWidth("title", gameData.menuText.common.close)),
        height: CELEBRATION_PANEL.badgesHeight,
        width: CELEBRATION_PANEL.width,
      }),
  },
] as const)("$name places its footer with align $align", ({ align, render }) => {
  render();
  const calls = vi.mocked(arrangeActions).mock.calls.map(([context]) => context);
  expect(calls.length).toBeGreaterThan(0);
  expect(calls.every((context) => context.variant === "footer")).toBe(true);
  expect(calls.at(-1)).toMatchObject({ align, variant: "footer" });
});
