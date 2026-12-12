import { wrapWords } from "@andornaut/game-kit/runtime/lines";
import { fontMetrics } from "@andornaut/game-kit/runtime/text/bitmapFont";
import { afterEach, expect, it, vi } from "vitest";

import { gameData } from "../data/index.ts";
import { type HelpAction, type HelpActionBounds, helpView } from "../help/index.ts";
import { type DomHelpInput, type HelpPressFeedback, showHelpScreen } from "../hud/dom/index.ts";
import { bodyTextWidth } from "../testing/bodyFont.ts";
import { FakeDocument, type FakeElement, fakeLayer, layerViews } from "../testing/fakeDom.ts";
import { gameFont } from "../testing/fontInk.ts";
import { domScale } from "../ui/domScale.ts";
import { modalTitleInk } from "../ui/modal/titleRole.ts";
import { HelpScene } from "./HelpScene.ts";

vi.mock("phaser", async () => ({
  Core: { Events: { PRE_RENDER: "prerender" } },
  Scene: class {},
  Scenes: (await import("@andornaut/game-kit/test/phaser/loaderStub")).PHASER_EVENTS.Scenes,
}));
vi.mock("virtual:art-files", () => ({ default: new Map() }));
afterEach(() => vi.useRealTimers());

function helpScreen(gesture: DomHelpInput["gesture"]) {
  const doc = new FakeDocument();
  const { element, layer } = fakeLayer(doc, domScale(2, { height: 560, width: 360, x: 0, y: 0 }));
  const fonts = { body: gameFont("font-body"), title: gameFont("font-title") };
  const view = helpView(
    gameData,
    {
      body: fontMetrics(fonts.body),
      inkWidth: () => 40,
      title: fontMetrics(fonts.title),
      titleInk: (line: string) => modalTitleInk(fonts.title, line),
      titleInkBottom: () => fontMetrics(fonts.title).inkBottom,
      wrapBody: (scale, width, text) =>
        wrapWords((line) => bodyTextWidth(scale, line), width, text),
      wrapNote: (_width, text) => [text],
    },
    1,
    undefined,
  );
  const presses = [vi.fn(), vi.fn()];
  const shown = showHelpScreen(layer, {
    fonts,
    footerPress: vi.fn(),
    ...(gesture === undefined ? {} : { gesture }),
    presses,
    reducedMotion: () => true,
    toGame: (point) => point,
    view,
  });
  const [dialog] = layerViews(element);
  return { dialog, doc, layer, nodes: dialog?.all() ?? [], presses, shown, view };
}

const controlName = (node: FakeElement) =>
  node.getAttribute("aria-label") ?? node.querySelector(".ui-control-label")?.textContent ?? null;

// Exercise the real scene's existing record while keeping Phaser rendering out of this DOM check.
function recordedPager() {
  const scene = new HelpScene() as unknown as {
    actions: HelpActionBounds;
    act(action: HelpAction): void;
    beginPagePress(point: { x: number; y: number }, feedback?: HelpPressFeedback): void;
    cancelPagePress(): void;
    endPagePress(point: { x: number; y: number }, cancelled: boolean): boolean;
    html: ReturnType<typeof showHelpScreen>;
    pressStart: unknown;
    updatePressFeedback(feedback: HelpPressFeedback | undefined): void;
  };
  const fixture = helpScreen({
    cancel: () => scene.cancelPagePress(),
    down: (event, feedback) =>
      scene.beginPagePress({ x: event.clientX, y: event.clientY }, feedback),
    move: (_event, feedback) => scene.updatePressFeedback(feedback),
    up: (event, cancelled) => scene.endPagePress({ x: event.clientX, y: event.clientY }, cancelled),
  });
  const act = vi.fn();
  Object.assign(scene, {
    act,
    actions: {
      footer: fixture.view.footer.hit,
      next: fixture.view.buttons[1]!.hit,
      previous: fixture.view.buttons[0]!.hit,
    },
    html: fixture.shown,
  });
  const next = fixture.nodes.find(
    (node) => node.tagName === "button" && controlName(node) === gameData.menuText.help.next,
  )!;
  const rect = fixture.view.buttons[1]!.hit;
  const contact = (type: string, target = next) => ({
    button: 0,
    buttons: type === "pointerdown" || type === "pointermove" ? 1 : 0,
    clientX: rect.x + rect.width / 2,
    clientY: rect.y + rect.height / 2,
    detail: type === "click" ? 1 : 0,
    isPrimary: true,
    pointerId: 31,
    preventDefault: vi.fn(),
    stopImmediatePropagation: vi.fn(),
    stopPropagation: vi.fn(),
    target,
    timeStamp: performance.now(),
    type,
  });
  const down = () => {
    const event = contact("pointerdown");
    fixture.doc.fire("pointerdown", event);
    fixture.dialog!.fire("pointerdown", event);
    next.fire("pointerdown", event);
  };
  return { ...fixture, act, contact, down, next, scene };
}

it("keeps the Kit cue on the existing Help record and turns the page only on release", async () => {
  const fixture = recordedPager();
  await vi.waitFor(() => expect(fixture.shown.accepts()).toBe(true));
  vi.useFakeTimers();
  fixture.down();
  expect(fixture.next.hasAttribute("data-ui-pressed")).toBe(true);
  vi.advanceTimersByTime(2000);
  expect(fixture.act).not.toHaveBeenCalled();
  expect(vi.getTimerCount()).toBe(0);
  fixture.doc.fire("pointermove", {
    ...fixture.contact("pointermove", fixture.dialog!),
    clientX: fixture.view.buttons[1]!.hit.x - 40,
  });
  expect(fixture.next.hasAttribute("data-ui-pressed")).toBe(false);
  fixture.doc.fire("pointermove", fixture.contact("pointermove"));
  expect(fixture.next.hasAttribute("data-ui-pressed")).toBe(true);
  fixture.doc.fire("pointerup", fixture.contact("pointerup"));
  expect(fixture.next.hasAttribute("data-ui-pressed")).toBe(false);
  expect(fixture.act).toHaveBeenCalledExactlyOnceWith({ kind: "advance" });
  const click = fixture.contact("click");
  fixture.dialog!.fire("click", click);
  expect(click.stopImmediatePropagation).toHaveBeenCalled();
  expect(fixture.presses[1]).not.toHaveBeenCalled();
  fixture.shown.destroy();
});

it.each(["cancel", "scope", "dispose"] as const)(
  "releases the same Help cue record on %s",
  async (boundary) => {
    const fixture = recordedPager();
    await vi.waitFor(() => expect(fixture.shown.accepts()).toBe(true));
    fixture.down();
    expect(fixture.next.hasAttribute("data-ui-pressed")).toBe(true);
    if (boundary === "cancel") {
      fixture.doc.fire("pointercancel", fixture.contact("pointercancel"));
    } else if (boundary === "scope") {
      fixture.layer.input.open().close();
    } else {
      fixture.shown.destroy();
    }
    expect(fixture.next.hasAttribute("data-ui-pressed")).toBe(false);
    expect(fixture.scene.pressStart).toBeUndefined();
    expect(fixture.act).not.toHaveBeenCalled();
    if (boundary !== "dispose") {
      fixture.shown.destroy();
    }
  },
);
