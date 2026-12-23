import { afterEach, describe, expect, it, vi } from "vitest";

import { createPressAdmission } from "../../pressAdmission.ts";
import {
  FakeDocument,
  fakeFontFace,
  type FakeFontLoad,
  fakeFontSet,
} from "../../testing/fakeDom.ts";
import { cutDomArt } from "./domCuts.ts";
import { mountUiLayer, UI_LAYER_ID, WEB_FONTS } from "./uiLayer.ts";

vi.mock("./domCuts.ts", () => ({
  cutDomArt: vi.fn(() => Promise.resolve("blob:cut")),
}));

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the HTML interface's layer", () => {
  it("mounts with no <style> element, which the page's CSP would block", () => {
    vi.stubGlobal("devicePixelRatio", 1);
    vi.stubGlobal("document", { body: null });
    vi.stubGlobal("FontFace", fakeFontFace([]));
    const doc = new FakeDocument();
    const createElement = vi.spyOn(doc, "createElement");
    const element = doc.createElement("div");
    element.hidden = true;
    const head = doc.createElement("head");
    const fonts = fakeFontSet();
    const page = Object.assign(doc, {
      fonts,
      getElementById: (id: string) => (id === UI_LAYER_ID ? element : null),
      head,
    });
    const canvas = {
      offsetHeight: 604,
      offsetLeft: 0,
      offsetParent: null,
      offsetTop: 0,
      offsetWidth: 360,
      style: { height: "604px", marginLeft: "", width: "360px" },
    };
    createElement.mockClear();

    const layer = mountUiLayer(page as unknown as Document, canvas as unknown as HTMLCanvasElement);

    expect(layer?.element).toBe(element);
    expect(element.hidden).toBe(false);
    expect(fonts.faces.size).toBe(Object.keys(WEB_FONTS).length);
    expect(createElement).not.toHaveBeenCalled();
    expect(head.children).toEqual([]);
  });
});

it("fails, naming the element, on a page with no #ui", () => {
  const page = { getElementById: () => null };
  expect(() => mountUiLayer(page as unknown as Document, {} as HTMLCanvasElement)).toThrow(
    `#${UI_LAYER_ID}`,
  );
});

it("promotes fonts without changing the provided world view or notifying disposed consumers", async () => {
  vi.stubGlobal("devicePixelRatio", 1);
  vi.stubGlobal("document", { body: null });
  const loads: FakeFontLoad[] = [];
  vi.stubGlobal("FontFace", fakeFontFace(loads));
  const doc = new FakeDocument();
  const element = doc.createElement("div");
  const page = Object.assign(doc, {
    fonts: fakeFontSet(),
    getElementById: () => element,
  });
  const canvas = {
    offsetHeight: 800,
    offsetLeft: 0,
    offsetParent: null,
    offsetTop: 0,
    offsetWidth: 600,
    style: { height: "800px", marginLeft: "", width: "600px" },
  };
  const press = createPressAdmission(() => false);
  const layer = mountUiLayer(
    page as unknown as Document,
    canvas as unknown as HTMLCanvasElement,
    (box) => ({ height: 560, width: 360, x: box.x + 120, y: box.y }),
    press,
  );
  expect(layer?.press).toBe(press);
  const changed = vi.fn();
  const off = layer?.onReady(changed);
  expect(changed).not.toHaveBeenCalled();
  expect(layer?.ready()).toBe(false);
  expect(layer?.scale()).toMatchObject({ origin: { x: 120, y: 0 }, unit: 1 });
  loads.forEach((load) => load.resolve());
  await Promise.resolve();
  expect(layer?.ready()).toBe(true);
  expect(changed).toHaveBeenCalledTimes(Object.keys(WEB_FONTS).length);
  off?.();
  layer?.dispose();
  expect(layer?.ready()).toBe(false);
  const stale = layer?.reveal([], element as unknown as HTMLElement);
  await expect(stale?.revealed).resolves.toBe(false);
});

it("reports a failed required font, retries only that face and stops notifying once disposed", async () => {
  vi.stubGlobal("devicePixelRatio", 1);
  vi.stubGlobal("document", { body: null });
  const loads: FakeFontLoad[] = [];
  vi.stubGlobal("FontFace", fakeFontFace(loads));
  const doc = new FakeDocument();
  const element = doc.createElement("div");
  const fonts = fakeFontSet();
  const page = Object.assign(doc, { fonts, getElementById: () => element });
  const canvas = {
    offsetHeight: 560,
    offsetLeft: 0,
    offsetParent: null,
    offsetTop: 0,
    offsetWidth: 360,
    style: { height: "560px", marginLeft: "", width: "360px" },
  };
  const layer = mountUiLayer(page as unknown as Document, canvas as unknown as HTMLCanvasElement)!;
  const changed = vi.fn();
  layer.onReady(changed);
  const statuses = () => layer.fonts.map((font) => font.status());
  expect(loads.map(({ family }) => family)).toEqual(
    Object.values(WEB_FONTS).map(({ family }) => family),
  );
  expect(statuses()).toEqual(["loading", "loading", "loading"]);
  loads[0]!.reject();
  loads[1]!.resolve();
  loads[2]!.resolve();
  await new Promise<void>((resolve) => {
    setTimeout(resolve, 0);
  });
  expect(statuses()).toEqual(["failed", "ready", "ready"]);
  expect(layer.ready()).toBe(false);
  const retried = layer.fonts.map((font) => font.retry());
  expect(loads).toHaveLength(4);
  expect(loads[3]!.family).toBe(loads[0]!.family);
  expect(fonts.faces.size).toBe(3);
  expect(statuses()).toEqual(["loading", "ready", "ready"]);
  layer.dispose();
  const calls = changed.mock.calls.length;
  loads[3]!.resolve();
  await Promise.all(retried);
  expect(statuses()).toEqual(["ready", "ready", "ready"]);
  expect(changed).toHaveBeenCalledTimes(calls);
  expect(layer.ready()).toBe(false);
});

it("notifies loading immediately and keeps good cuts when retrying unrelated HUD art", async () => {
  vi.stubGlobal("devicePixelRatio", 1);
  vi.stubGlobal("document", { body: null });
  const loads: FakeFontLoad[] = [];
  vi.stubGlobal("FontFace", fakeFontFace(loads));
  const doc = new FakeDocument();
  const originalCreate = doc.createElement.bind(doc);
  let hudAttempts = 0;
  vi.spyOn(doc, "createElement").mockImplementation((tag) => {
    const element = originalCreate(tag);
    if (tag === "img") {
      Object.assign(element, {
        decode() {
          if (
            (this as unknown as { src: string }).src.includes("hud-required.png") &&
            hudAttempts++ === 0
          ) {
            return Promise.reject(new Error("HUD unavailable"));
          }
          return Promise.resolve();
        },
      });
    }
    return element;
  });
  const root = doc.createElement("div");
  const page = Object.assign(doc, {
    baseURI: "https://example.test/",
    fonts: fakeFontSet(),
    getElementById: () => root,
  });
  const canvas = {
    offsetHeight: 560,
    offsetLeft: 0,
    offsetParent: null,
    offsetTop: 0,
    offsetWidth: 360,
    style: { height: "560px", marginLeft: "", width: "360px" },
  };
  const layer = mountUiLayer(page as unknown as Document, canvas as unknown as HTMLCanvasElement)!;
  loads.forEach((load) => load.resolve());
  expect(root.style.getPropertyValue("--adw-ui-detail-card-image")).toBe("");
  layer.requireAssets([]);
  await new Promise<void>((resolve) => {
    setTimeout(resolve, 0);
  });
  expect(layer.ready()).toBe(true);
  expect(root.style.getPropertyValue("--adw-ui-detail-card-image")).toBe('url("blob:cut")');
  expect(root.style.getPropertyValue("--adw-ui-detail-card-slice")).toBe("8 8 8 8");
  const states: string[] = [];
  const off = layer.onReady(() => states.push(layer.assetStatus()));
  layer.requireAssets([{ kind: "image", url: "/hud-required.png" }]);
  expect(states).toEqual(["loading"]);
  await new Promise<void>((resolve) => {
    setTimeout(resolve, 0);
  });
  expect(layer.failedAssets()).toEqual(["/hud-required.png"]);
  const cut = vi.mocked(cutDomArt).mock.calls.length;
  layer.retryAssets();
  await new Promise<void>((resolve) => {
    setTimeout(resolve, 0);
  });
  expect(layer.ready()).toBe(true);
  expect(vi.mocked(cutDomArt).mock.calls.length).toBe(cut);
  expect(root.style.getPropertyValue("--adw-ui-detail-card-image")).toBe('url("blob:cut")');
  off();
  layer.dispose();
});
