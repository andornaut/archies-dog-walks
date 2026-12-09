import { access, readFile } from "node:fs/promises";

import { rootRelativeUrls } from "@andornaut/game-kit/build/precacheList";
import { installStepsDialogHtml } from "@andornaut/game-kit/runtime/web/pwa/installSteps";
import { PNG } from "pngjs";
import { describe, expect, it } from "vitest";

import palette from "../../shared/palette.json" with { type: "json" };
import { gameData } from "../data/index.ts";

const HOME_PAGE = new URL("../../pages/index.html", import.meta.url);
const SKY_BACKDROP = new URL("../../public/art/images/backdrop-yonge-street.png", import.meta.url);

describe("the game homepage", () => {
  it("keeps the themed hero, compact About and Controls in reading order", async () => {
    const html = await readFile(HOME_PAGE, "utf8");
    const main = /<main>([\s\S]*?)<\/main>/u.exec(html)?.[1] ?? "";
    expect(main).toMatch(/<header class="hero">/u);
    expect([...main.matchAll(/<h2[^>]*>([^<]+)<\/h2>/gu)].map(([, title]) => title)).toEqual([
      "About",
      "Controls",
    ]);
    const about = /<ul class="about-highlights">([\s\S]*?)<\/ul>/u.exec(main)?.[1] ?? "";
    expect([...about.matchAll(/<li>/gu)]).toHaveLength(3);
    expect(main).toContain(`Walk a pack of dogs through ${gameData.world.name}.`);
    expect(main).toContain("/art/images/logo.png");
    expect(html).not.toMatch(/<(?:footer|nav)\b/u);
  });

  it("keeps Play before conditional Install, preserves metadata and has no site navigation", async () => {
    const html = await readFile(HOME_PAGE, "utf8");
    expect(html).toContain("<title>Archie's Dog Walks</title>");
    for (const property of ["og:description", "og:image", "og:title", "og:type", "og:url"]) {
      expect(html).toContain(`property="${property}"`);
    }
    for (const name of [
      "description",
      "twitter:description",
      "twitter:image",
      "twitter:title",
      "viewport",
    ]) {
      expect(html).toContain(`name="${name}"`);
    }
    for (const relationship of ["canonical", "manifest", "apple-touch-icon"]) {
      expect(html).toContain(`rel="${relationship}"`);
    }
    const actions = /<div class="actions">([\s\S]*?)<\/div>/u.exec(html)?.[1] ?? "";
    expect(actions).toMatch(/<button[^>]*id="install"[^>]*hidden/u);
    expect(actions).toMatch(/<a[^>]*class="play [^"]*"[^>]*href="\/play\/"/u);
    expect(html).toContain('src="/src/homePage/main.ts"');
    expect(actions.indexOf('class="play ')).toBeLessThan(actions.indexOf('id="install"'));
    expect(html).toContain('<link rel="stylesheet" href="/controls.css" />');
    expect(html).not.toContain("/nav.js");
    expect(html).not.toContain("/nav.css");
    expect(html).not.toMatch(/href="\/(?:art|tuning)\//u);
  });

  it("removes retired public pages while preserving game artwork", async () => {
    await Promise.all(
      ["../../pages/tuning/index.html", "../../public/art/index.html"].map((path) =>
        expect(access(new URL(path, import.meta.url))).rejects.toThrow(),
      ),
    );
    await expect(access(SKY_BACKDROP)).resolves.toBeUndefined();
    await expect(
      access(new URL("../../public/art/manifest.json", import.meta.url)),
    ).resolves.toBeUndefined();
  });

  // A build skips a named public file that is missing (publicFilesPlugin), so this catches it.
  it.each(["index.html", "play/index.html"])(
    "names only art public/art/ holds in pages/%s",
    async (page) => {
      const html = await readFile(new URL(`../../pages/${page}`, import.meta.url), "utf8");
      const art = rootRelativeUrls(html).filter((url) => url.startsWith("/art/"));
      await Promise.all(art.map((url) => access(new URL(`../../public${url}`, import.meta.url))));
    },
  );

  it("exposes gameplay and menu controls as semantic Action and Input tables", async () => {
    const html = await readFile(HOME_PAGE, "utf8");
    const tables = [...html.matchAll(/<table>([\s\S]*?)<\/table>/gu)].map(([, table]) => table!);
    expect(tables).toHaveLength(2);
    expect(
      tables.map((table) => /<caption>\s*([^<]+?)\s*<\/caption>/u.exec(table)?.[1]?.trim()),
    ).toEqual(["Walking", "Menus and loadout"]);
    for (const table of tables) {
      const headers = /<thead>([\s\S]*?)<\/thead>/u.exec(table)?.[1] ?? "";
      expect(
        [...headers.matchAll(/<th scope="col">([^<]+)<\/th>/gu)].map(([, text]) => text),
      ).toEqual(["Action", "Input"]);
      const rows = /<tbody>([\s\S]*?)<\/tbody>/u.exec(table)?.[1] ?? "";
      for (const [, row] of rows.matchAll(/<tr>([\s\S]*?)<\/tr>/gu)) {
        expect(row).toMatch(/<th scope="row">[^<]+<\/th>/u);
        expect(row).toMatch(/<td>[\s\S]+<\/td>/u);
      }
    }
    expect(html).toContain("Tap either half of the road");
    expect(html).toContain("Press and hold");
    expect(html).toContain("right-click an available action");
  });

  // No build step writes the kit's dialog into the page, so the page carries it by hand: the same
  // markup, up to whitespace between tags and character references.
  it("carries Game Kit's install steps dialog with the page's classes", async () => {
    const references: Readonly<Record<string, string>> = {
      "&#39;": "'",
      "&amp;": "&",
      "&gt;": ">",
      "&lt;": "<",
      "&quot;": '"',
    };
    const plain = (markup: string) =>
      markup
        .replaceAll(/\s+/gu, " ")
        .replaceAll(/ ?(<|>) ?/gu, "$1")
        .replaceAll(/&(?:#39|amp|gt|lt|quot);/gu, (reference) => references[reference]!);
    const html = await readFile(HOME_PAGE, "utf8");
    const page = /<dialog\b[^>]*\bid="install-steps"[\s\S]*?<\/dialog>/u.exec(html)?.[0] ?? "";
    const kit = installStepsDialogHtml({
      classes: {
        body: "steps-body",
        close: "steps-close app-button app-button--display app-button--fit",
        dialog: "steps card-panel",
      },
      closeLabel: gameData.menuText.common.close,
      id: "install-steps",
    });
    expect(plain(page)).toBe(plain(kit));
  });
});

describe("the home page's sky band", () => {
  it("runs the backdrop's top row on above it, in the palette colour of that name", async () => {
    const html = await readFile(HOME_PAGE, "utf8");
    const name = /\.sky\s*\{[^}]*background:\s*var\(--palette-([a-z]+)\)/u.exec(html)?.[1] ?? "";
    const hex = palette[name as keyof typeof palette]?.hex;
    const { data } = PNG.sync.read(await readFile(SKY_BACKDROP));
    const topLeft = [...data.subarray(0, 3)].map((byte) => byte.toString(16).padStart(2, "0"));
    expect({ hex, name }).toEqual({
      hex: topLeft.join(""),
      name: Object.entries(palette).find(([, colour]) => colour.hex === hex)?.[0],
    });
  });
});
