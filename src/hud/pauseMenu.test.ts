import { fillNames, sentences, wrapWords } from "@andornaut/game-kit/runtime/lines";
import { rectsOverlap } from "@andornaut/game-kit/runtime/rect";
import { inkRowsOfLines } from "@andornaut/game-kit/runtime/text/bitmapFont";
import { describe, expect, it } from "vitest";

import { BUTTON_SIZE, gameData } from "../data/index.ts";
import { overlayRegion } from "../home/homeBar.ts";
import { SCREEN_LAYOUT } from "../layout/screen.ts";
import { dollarText } from "../presentation/currency.ts";
import { walkLength } from "../rules/route.ts";
import { bodyTextWidth } from "../testing/bodyFont.ts";
import { fontFileMetrics, inkWidth } from "../testing/fontInk.ts";
import { MODAL, modalActionWidth, modalFamilyWidth } from "../ui/modal/layout.ts";
import { PAUSE_MENU_ITEMS, pauseMenuItemLabel } from "../ui/navigationMenu.ts";
import { cents } from "../units.ts";
import {
  HOME_QUESTION_ANSWERS,
  NOTE_PLATE,
  notePartTops,
  noteTextRoom,
  PAUSE_NOTE_LINES,
  questionLayout,
  QUIT_QUESTION_ANSWERS,
} from "./pauseMenu.ts";
import { TOP_BAR_BUTTONS } from "./topBar.ts";

const { walkView } = SCREEN_LAYOUT;
const BODY = fontFileMetrics("font-body");
// A line's width at the note's scale.
const bodyWidth = (line: string) => bodyTextWidth(NOTE_PLATE.scale, line);
const longer = (a: string, b: string): string => (bodyWidth(b) > bodyWidth(a) ? b : a);

describe("the menus' hit areas", () => {
  it("fits three actions in one row at their minimum room and stacks one pixel below it", () => {
    const buttonWidths = [
      BUTTON_SIZE.icon.target,
      BUTTON_SIZE.icon.target + 8,
      BUTTON_SIZE.icon.target + 16,
    ];
    const panelWidth =
      buttonWidths.reduce((sum, width) => sum + width, 0) + 2 * BUTTON_SIZE.gap + 2 * MODAL.pad;
    const parts = { buttonCount: buttonWidths.length, buttonWidths, noteLines: 1, primary: 1 };
    const row = questionLayout(BODY, walkView, { ...parts, panelWidth });
    const stack = questionLayout(BODY, walkView, { ...parts, panelWidth: panelWidth - 1 });

    const visualOrder = [0, 2, 1];
    const rowButtons = visualOrder.map((index) => row.buttons[index]!);
    const stackButtons = visualOrder.map((index) => stack.buttons[index]!);
    expect(rowButtons.map(({ width }) => width)).toEqual(
      visualOrder.map((index) => buttonWidths[index]),
    );
    expect(rowButtons.map(({ y }) => y)).toEqual(Array(3).fill(rowButtons[0]!.y));
    expect(
      rowButtons
        .slice(1)
        .map(({ x }, index) => x - rowButtons[index]!.x - rowButtons[index]!.width),
    ).toEqual([BUTTON_SIZE.gap, BUTTON_SIZE.gap]);
    expect(stackButtons.map(({ width }) => width)).toEqual(
      Array(3).fill(Math.max(...buttonWidths)),
    );
    expect(
      stackButtons
        .slice(1)
        .map(({ y }, index) => y - stackButtons[index]!.y - stackButtons[index]!.height),
    ).toEqual([BUTTON_SIZE.stackGap, BUTTON_SIZE.stackGap]);
    for (const { buttons, hits, notePlate, panel } of [row, stack]) {
      expect(notePlate.y + notePlate.height).toBeLessThan(buttons[0]!.y);
      const primary = buttons[parts.primary]!;
      expect(primary.y + primary.height + MODAL.pad).toBe(panel.y + panel.height);
      hits.forEach((hit, index) => {
        expect(hits.slice(index + 1).some((next) => rectsOverlap(hit, next))).toBe(false);
      });
    }
  });

  // The top bar's buttons stay live while the menu is up, so no menu button may reach them.
  it("keep each clear of the next and of the top bar's buttons", () => {
    const cases = [
      {
        labels: PAUSE_MENU_ITEMS.map((key) => pauseMenuItemLabel(gameData, key)),
        noteLines: 2,
      },
      {
        labels: HOME_QUESTION_ANSWERS.map((key) => gameData.runText.homeQuestion[key]),
        noteLines: 3,
      },
      {
        labels: QUIT_QUESTION_ANSWERS.map((key) => gameData.homeText.backExit[key]),
        noteLines: 0,
      },
    ];
    for (const { labels, noteLines } of cases) {
      const buttonWidths = labels.map((label, i) =>
        modalActionWidth(inkWidth("font-title", { scale: 2 }, `${i + 1} ${label}`.toUpperCase())),
      );
      const { hits, panel } = questionLayout(BODY, walkView, {
        buttonCount: labels.length,
        buttonWidths,
        noteLines,
      });
      expect(panel.y).toBeGreaterThanOrEqual(walkView.y);
      expect(panel.y + panel.height).toBeLessThanOrEqual(walkView.y + walkView.height);
      expect(new Set(hits.map(({ width, x }) => `${x}:${width}`)).size).toBe(1);
      expect(hits[0]?.width).toBe(Math.max(...buttonWidths));
      hits
        .slice(1)
        .forEach((hit, i) =>
          expect(hit.y).toBeGreaterThan((hits[i]?.y ?? 0) + (hits[i]?.height ?? 0)),
        );
      hits.forEach((hit, i) => {
        hits.slice(i + 1).forEach((next) => expect(rectsOverlap(hit, next)).toBe(false));
      });
      for (const hit of hits) {
        for (const button of Object.values(TOP_BAR_BUTTONS)) {
          expect(hit.y).toBeGreaterThanOrEqual(button.hit.y + button.hit.height);
        }
      }
    }
  });
});

describe("notePartTops", () => {
  it("starts the first part at the plate's padding and each next on the line after", () => {
    const plate = questionLayout(BODY, walkView, { buttonCount: 2, noteLines: 4 }).notePlate;
    const first = plate.y + NOTE_PLATE.padTop;
    const pitch = BODY.lineHeight * NOTE_PLATE.scale;
    expect(notePartTops(BODY, plate, [2, 1, 1])).toEqual([
      first,
      first + 2 * pitch,
      first + 3 * pitch,
    ]);
  });
});

describe("the Home question's panel", () => {
  it("fits its longest note in the band and road, with no zone done and the most money", () => {
    const words = gameData.runText.homeQuestion;
    const money = dollarText(cents(9_999_900));
    const zone = gameData.world.zones.map((candidate) => candidate.name).reduce(longer);
    const note = [
      fillNames(words.lose, { lost: money, zone }),
      fillNames(words.zonesLeft, { count: String(walkLength(gameData) - 1) }),
    ];
    const parts = { buttonCount: 2, noteLines: 0 };
    const room = noteTextRoom(questionLayout(BODY, walkView, parts).notePlate);
    const lines = note.flatMap((text) => wrapWords(bodyWidth, room, text));
    expect(lines.filter((line) => bodyWidth(line) > room)).toEqual([]);
    const { panel } = questionLayout(BODY, walkView, { ...parts, noteLines: lines.length });
    expect(panel.y).toBeGreaterThanOrEqual(walkView.y);
    expect(panel.y + panel.height).toBeLessThanOrEqual(walkView.y + walkView.height);
  });
});

describe("a question's panel width", () => {
  const parts = { buttonCount: 2, noteLines: 1 };
  const medium = modalFamilyWidth(walkView.width - 2 * MODAL.margin, "medium");
  const large = modalFamilyWidth(walkView.width - 2 * MODAL.margin, "large");

  it("is the Medium family's without one given", () => {
    expect(questionLayout(BODY, walkView, parts).panel.width).toBe(medium);
    expect(questionLayout(BODY, walkView, { ...parts, panelWidth: medium })).toEqual(
      questionLayout(BODY, walkView, parts),
    );
  });

  it("is the one given, held to the area within its margins, the buttons centred in it", () => {
    const { buttons, notePlate, panel } = questionLayout(BODY, walkView, {
      ...parts,
      panelWidth: large,
    });
    expect(panel.width).toBe(large);
    expect(notePlate.width).toBe(large - 2 * MODAL.pad);
    for (const button of buttons) {
      expect(button.x - panel.x).toBe(panel.x + panel.width - (button.x + button.width));
    }
    const wide = questionLayout(BODY, walkView, { ...parts, panelWidth: 1000 });
    expect(wide.panel.width).toBe(walkView.width - 2 * MODAL.margin);
  });
});

describe("the Quit question's panel", () => {
  // No note: the buttons follow the title, in the home screen under its top bar.
  it("puts its buttons under the header, inside the home screen", () => {
    const home = overlayRegion("home");
    const parts = { buttonCount: QUIT_QUESTION_ANSWERS.length, noteLines: 0 };
    const quit = questionLayout(BODY, home, parts);
    expect(Math.min(...quit.buttons.map(({ y }) => y))).toBe(quit.panel.y + MODAL.header);
    expect(quit.panel.y).toBeGreaterThanOrEqual(home.y);
    expect(quit.panel.y + quit.panel.height).toBeLessThanOrEqual(home.y + home.height);
  });
});

// The pause menu's own note, each sentence starting a line, wraps at 2x onto the lines its
// plate is laid out for, in a panel inside the band and road, the last line's lowest ink inside
// the plate. The walk's cash stays under $1,000.
describe("the pause menu's note", () => {
  const words = gameData.menuText.pause;
  const cash = dollarText(cents(99_900));

  it.each([
    ["keeping some of the cash", fillNames(words.note, { cash, kept: cash })],
    ["keeping all the cash", fillNames(words.noteAll, { cash })],
  ])("sets its note %s on the lines of its plate", (_name, note) => {
    const parts = { buttonCount: PAUSE_MENU_ITEMS.length, noteLines: PAUSE_NOTE_LINES };
    const { buttons, notePlate, panel } = questionLayout(BODY, walkView, parts);
    const room = noteTextRoom(notePlate);
    const lines = sentences(note).flatMap((sentence) => wrapWords(bodyWidth, room, sentence));
    expect(lines.filter((line) => bodyWidth(line) > room)).toEqual([]);
    expect(lines.length).toBeLessThanOrEqual(PAUSE_NOTE_LINES);
    const first = buttons[0]!;
    const resume = buttons.at(-1)!;
    expect(notePlate.y + notePlate.height).toBeLessThan(first.y);
    expect(resume.x + resume.width / 2).toBe(panel.x + panel.width / 2);
    expect(panel.y + panel.height - resume.y - resume.height).toBe(MODAL.pad);
    expect(panel.y + panel.height).toBeLessThanOrEqual(walkView.y + walkView.height);
    const [top = 0] = notePartTops(BODY, notePlate, [PAUSE_NOTE_LINES]);
    const inkBottom = top + inkRowsOfLines(BODY, PAUSE_NOTE_LINES) * NOTE_PLATE.scale;
    expect(inkBottom).toBeLessThanOrEqual(notePlate.y + notePlate.height);
  });
});

it("fits confirmation choices without a separate dismissal reservation", () => {
  const layout = questionLayout(BODY, walkView, {
    buttonCount: HOME_QUESTION_ANSWERS.length,
    noteLines: 2,
  });
  const last = layout.buttons.at(-1)!;
  expect(last.y + last.height + MODAL.pad).toBe(layout.panel.y + layout.panel.height);
  expect(layout.notePlate.y + layout.notePlate.height).toBeLessThan(layout.buttons[0]!.y);
  expect(layout.buttons).toHaveLength(HOME_QUESTION_ANSWERS.length);
});
