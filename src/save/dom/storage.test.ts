import { saveStore } from "@andornaut/game-kit/runtime/save/saveStore";
import { localSaveStorage } from "@andornaut/game-kit/runtime/web/save/dom/localSaveStorage";
import { storageFixture } from "@andornaut/game-kit/test/storageFixture";
import { expect, it, vi } from "vitest";

import { testContext } from "../../testing/saves.ts";
import { SAVE_KEYS } from "../storage.ts";
import { pageSaveStore } from "./index.ts";

vi.mock("@andornaut/game-kit/runtime/save/saveStore", () => ({ saveStore: vi.fn() }));
vi.mock("@andornaut/game-kit/runtime/web/save/dom/localSaveStorage", async (importOriginal) => {
  const actual =
    await importOriginal<
      typeof import("@andornaut/game-kit/runtime/web/save/dom/localSaveStorage")
    >();
  return { ...actual, localSaveStorage: vi.fn() };
});

it("uses the browser storage adapter for the page save store", () => {
  const storage = storageFixture();
  vi.mocked(localSaveStorage).mockReturnValueOnce(storage);
  vi.mocked(saveStore).mockClear();
  pageSaveStore(testContext);
  expect(localSaveStorage).toHaveBeenCalledOnce();
  expect(saveStore).toHaveBeenCalledWith(storage, SAVE_KEYS, expect.any(Object));
});
