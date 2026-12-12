import { decodePng } from "@andornaut/art-kit/build/png";
import { pageLocalStore } from "@andornaut/game-kit/runtime/web/save/dom/pageLocalStore";
import { failingLocalStorage } from "@andornaut/game-kit/test/dom/failingLocalStorage";
import crashArt from "virtual:adw-crash-art";
import { afterEach, expect, it, vi } from "vitest";

import { BUTTON_SIZE } from "../data/index.ts";
import { MENU_TEXT } from "../data/menuText.ts";
import { DeviceSettings, SETTINGS_KEYS } from "../save/settings.ts";
import { FakeDocument } from "../testing/fakeDom.ts";
import { mountMuteControl } from "../ui/dom/muteControl.ts";
import { PALETTE } from "../ui/palette.ts";
import { topBarGlyphRect, topSectionLayout } from "../ui/topSection.ts";

afterEach(() => vi.unstubAllGlobals());

// The device settings' store over entries, as the page's localStorage gives one.
const storeOf = (entries?: Map<string, string>) =>
  pageLocalStore({ localStorage: failingLocalStorage({}, entries) });

it("shares pre-profile mute with the device settings, follows external changes and disposes input", () => {
  const entries = new Map<string, string>();
  const settings = new DeviceSettings(storeOf(entries), false);
  const disconnect = vi.fn();
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      disconnect = disconnect;
    },
  );
  const doc = new FakeDocument();
  const parent = Object.assign(doc.createElement("div"), { clientHeight: 560, clientWidth: 360 });
  doc.body.append(parent);
  const remove = mountMuteControl(settings, parent as unknown as HTMLElement);
  // The control draws the top bar's Sound from inlined art, so the crash screen loads no file.
  const button = parent.all().find((node) => node.tagName === "button")!;
  expect(button.classList.contains("adw-top-section-button")).toBe(true);
  expect(button.getAttribute("data-ui-button-role")).toBe("navigation");
  const images = parent
    .all()
    .map((node) => node.style.backgroundImage)
    .filter(Boolean);
  expect(images).toEqual(
    [crashArt.face, crashArt.facePressed, crashArt.sound].map((url) => `url("${url}")`),
  );
  for (const url of [crashArt.face, crashArt.facePressed, crashArt.sound]) {
    const image = decodePng(Buffer.from(url.replace(/^data:image\/png;base64,/, ""), "base64"));
    expect(image.width).toBeGreaterThan(0);
  }
  expect(parent.children[0]?.style.getPropertyValue("--adw-cyan")).toBe(
    `#${PALETTE.cyan.toString(16)}`,
  );
  expect(button.getAttribute("aria-label")).toBe(MENU_TEXT.settings.sound);
  expect(button.getAttribute("role")).toBeNull();
  expect(button.getAttribute("aria-pressed")).toBe("true");
  button.focus();
  button.fire("click");
  expect(doc.activeElement).toBe(button);
  expect(settings.current.muted).toBe(true);
  expect(entries.get(SETTINGS_KEYS.muted)).toBe("on");
  expect(entries.size).toBe(1);
  settings.setMuted(false);
  expect(button.getAttribute("aria-pressed")).toBe("true");
  const key = {
    code: "KeyM",
    key: "m",
    preventDefault: vi.fn(),
    repeat: false,
    stopPropagation: vi.fn(),
  };
  doc.defaultView.fire("keydown", key);
  expect(settings.current.muted).toBe(true);
  expect(key.preventDefault).toHaveBeenCalledOnce();
  doc.defaultView.fire("keydown", { ...key, repeat: true });
  expect(settings.current.muted).toBe(true);
  remove();
  expect(disconnect).toHaveBeenCalledOnce();
  expect(parent.children).toEqual([]);
  doc.defaultView.fire("keydown", key);
  expect(settings.current.muted).toBe(true);
});

it("ignores the inert loading endpoint when the crash endpoint owns the same window", () => {
  const settings = new DeviceSettings(storeOf(), false);
  const changed = vi.fn();
  const stop = settings.onChange(changed);
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      disconnect() {}
    },
  );
  const doc = new FakeDocument();
  const boot = Object.assign(doc.createElement("div"), { clientHeight: 560, clientWidth: 360 });
  const crash = Object.assign(doc.createElement("div"), { clientHeight: 560, clientWidth: 360 });
  doc.body.append(boot, crash);
  const removeBoot = mountMuteControl(settings, boot as unknown as HTMLElement);
  boot.inert = true;
  const removeCrash = mountMuteControl(settings, crash as unknown as HTMLElement);
  doc.defaultView.fire("keydown", {
    code: "KeyM",
    key: "m",
    preventDefault: vi.fn(),
    repeat: false,
    stopPropagation: vi.fn(),
  });
  expect(settings.current.muted).toBe(true);
  expect(changed).toHaveBeenCalledOnce();
  removeBoot();
  removeCrash();
  stop();
});

it.each(["hidden", "inert"] as const)(
  "rechecks a %s standalone endpoint before native activation and restores its current state",
  (barrier) => {
    const settings = new DeviceSettings(storeOf(), false);
    const doc = new FakeDocument();
    const parent = Object.assign(doc.createElement("div"), { clientHeight: 560, clientWidth: 360 });
    doc.body.append(parent);
    const remove = mountMuteControl(settings, parent as unknown as HTMLElement);
    const button = parent.all().find((node) => node.tagName === "button")!;
    const click = () =>
      button.fire("click", { preventDefault: vi.fn(), stopImmediatePropagation: vi.fn() });
    parent[barrier] = true;
    click();
    expect(settings.current.muted).toBe(false);
    parent[barrier] = false;
    click();
    expect(settings.current.muted).toBe(true);
    expect(button.getAttribute("aria-pressed")).toBe("false");
    doc.hidden = true;
    click();
    expect(settings.current.muted).toBe(true);
    remove();
    doc.hidden = false;
    click();
    expect(settings.current.muted).toBe(true);
  },
);

it("lets the Kit hold the pressed face for a pointer press and sinks the face by the press dip", () => {
  vi.useFakeTimers();
  const settings = new DeviceSettings(storeOf(), false);
  const doc = new FakeDocument();
  Object.assign(doc.defaultView, {
    clearTimeout: globalThis.clearTimeout,
    performance: { now: () => Date.now() },
    setTimeout: globalThis.setTimeout,
  });
  const parent = Object.assign(doc.createElement("div"), { clientHeight: 560, clientWidth: 360 });
  doc.body.append(parent);
  const remove = mountMuteControl(settings, parent as unknown as HTMLElement);
  const view = parent.children[0]!;
  const button = parent.all().find((node) => node.tagName === "button")!;
  const glyph = parent.all().find((node) => node.classList.contains("adw-standalone-mute-glyph"))!;
  const [, control] = topSectionLayout(["mute", "menu"]).controls[0]!;
  // The rest placement; muteControl.css sinks the fill and glyph by the dip while pressed.
  expect(Number.parseFloat(glyph.style.top!)).toBe(
    topBarGlyphRect(control.face).y - control.face.y,
  );
  expect(view.style.getPropertyValue("--adw-press-dip")).toBe(`${BUTTON_SIZE.press}px`);
  expect(button.getAttribute("data-ui-press-feedback")).toBe("owned");
  const pointer = (type: string, clientX = 10) => ({
    button: 0,
    buttons: type === "pointerdown" ? 1 : 0,
    clientX,
    clientY: 10,
    isPrimary: true,
    pointerId: 1,
    preventDefault: vi.fn(),
    stopImmediatePropagation: vi.fn(),
    stopPropagation: vi.fn(),
    target: button,
    timeStamp: Date.now(),
    type,
  });
  view.fire("pointerdown", pointer("pointerdown"));
  expect(button.hasAttribute("data-ui-pressed")).toBe(true);
  doc.fire("pointermove", pointer("pointermove", 100));
  expect(button.hasAttribute("data-ui-pressed")).toBe(false);
  doc.fire("pointercancel", pointer("pointercancel", 100));
  remove();
  vi.useRealTimers();
});

it("shows the Sound icon alone and exposes its toggle state", () => {
  const settings = new DeviceSettings(storeOf(), false);
  const doc = new FakeDocument();
  const parent = Object.assign(doc.createElement("div"), { clientHeight: 560, clientWidth: 360 });
  doc.body.append(parent);
  const remove = mountMuteControl(settings, parent as unknown as HTMLElement);
  const view = parent.children[0]!;
  const button = view.children[0]!;
  expect(view.children).toEqual([button]);
  expect(button.getAttribute("aria-label")).toBe(MENU_TEXT.settings.sound);
  expect(button.getAttribute("aria-pressed")).toBe("true");
  expect(button.getAttribute("data-muted")).toBe("false");
  settings.setMuted(true);
  expect(view.children).toEqual([button]);
  expect(button.getAttribute("aria-pressed")).toBe("false");
  expect(button.getAttribute("data-muted")).toBe("true");
  remove();
});
