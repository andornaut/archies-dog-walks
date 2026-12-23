import type { LoadingAttemptState } from "@andornaut/game-kit/runtime/load/loadingAttempts";
import { expect, it, vi } from "vitest";

import { SCREEN_CONFIG } from "../../data/screen.ts";
import { FakeDocument, type FakeElement, fakeLayer } from "../../testing/fakeDom.ts";
import { mountLaunchFailure } from "./launchFailure.ts";
import { mountLoadingError } from "./loadingError.ts";

// The kit's own failure view and modal layer run here, so the focus is theirs.
vi.mock("./modalLifecycle.ts", () => ({ guardNativeInput: () => vi.fn() }));

type Show = (state: LoadingAttemptState) => void;

const views: readonly [string, (doc: FakeDocument, parent: FakeElement) => Show][] = [
  [
    "launch failure",
    (doc, parent) => {
      Object.assign(doc.defaultView, {
        innerHeight: SCREEN_CONFIG.height,
        innerWidth: SCREEN_CONFIG.width,
      });
      return mountLaunchFailure(vi.fn(), parent as unknown as HTMLElement).update;
    },
  ],
  [
    "required loading error",
    (doc, parent) => {
      const { layer } = fakeLayer(doc, { dpr: 1, origin: { x: 0, y: 0 }, unit: 1 });
      return mountLoadingError({ layer, retry: vi.fn() }, parent as unknown as HTMLElement).show;
    },
  ],
];

it.each(views)("returns focus to Retry when a retry fails again: %s", (_name, mount) => {
  const doc = new FakeDocument();
  const parent = doc.createElement("main");
  doc.body.append(parent);
  const show = mount(doc, parent);
  show({ attempt: 1, error: "503", kind: "failed" });
  const button = parent.all().find((node) => node.tagName === "button")!;
  expect(doc.activeElement).toBe(button);
  show({ attempt: 2, kind: "loading" });
  expect(button.disabled).toBe(true);
  // A browser moves the focus off a control that becomes disabled and hidden.
  button.blur();
  show({ attempt: 3, error: "503", kind: "failed" });
  expect(doc.activeElement).toBe(button);
});
