---
title: Art style and assets
read-when: You draw or change art, sound, an art generator or an exported asset
updated: 2026-12-24
---

## Current state

Art is drawn by TypeScript generators in `art/tools/`, which Node runs directly. They write the PNG, JSON, font and sound files under `public/art/`, the icons, `public/og-image.png`, and the palette, verge and roadside tables in `shared/`. The outputs, `public/art/manifest.json` and `art/build-receipt.json` are committed. `make art-regenerate` updates the outputs and the receipt in a container; `npm run art:manifest` updates the manifest. The [art README](../../art/README.md) gives the method, the [style guide](../../art/style-guide.md) the visual rules and the [inventory](../../art/inventory.md) every key.

## Decisions

### Pipeline

- Change the generator, never an export: a rebuild overwrites it. Commit the export, the receipt and the manifest with the generator change (adw-0021, [rebuilding](../../art/README.md#rebuilding)).
- Art tools read game data and layout from `shared/export/`, never from `src/`, so the two sides share one contract (adw-0021).
- The exports are the only art outputs. A test fails on an Aseprite file under `art/`, because nothing reads one (adw-0078).
- Art Kit owns shared drawing, raster and build mechanisms; the generators hold this game's art and the helpers for its own palette, exports and roads (adw-0065, adw-0115).
- `build.ts --check` compares files without Git, so it also proves a clean copy reproduces (adw-0067).
- The commands that make a shared table print it by default and write it with `--write`; an art build also writes the tables (adw-0040, [art README](../../art/README.md#tools)).
- Neighbourhoods, dogs and items take the names players see, in Canadian spelling, in keys, tools and docs, and are renamed together with their exports. Family prefixes such as `card-zone-` are internal (adw-0041).
- The app icons scale Archie's portrait; the favicons are drawn from his face alone, to stay readable (adw-0053).
- The two canvas grabs in `public/art/site/` come from the running game and are the one exemption from the palette check, because the canvas blends translucent layers (adw-0033).

### Style

- Exports use the 64-colour house palette: Endesga 32 plus 32 Toronto colours. Disabled and locked UI adds four neutral greys, because the palette's own greys are cool, and the Start picker adds a few colours of its own (adw-0012, adw-0040, [style guide](../../art/style-guide.md#palette-and-outlines)).
- Most sprite outlines are darker steps of the fill's own ramp, so sprites sit in the palette. Faces and portraits take an ink outer line, and ground decals none. A road outline continues down its ramp until it holds 3:1 on the roads, before falling back to ink; a sprite dark all over takes a grey outline (adw-0001, adw-0020, [style guide](../../art/style-guide.md#palette-and-outlines)).
- Art is judged at the size it is shown: no single-pixel specks, dither or stray glints, which turn to noise at the smallest depth step (adw-0049). Verge paving may carry a few single-pixel dots ([verges](../../art/style-guide.md#verges)).
- An obstacle must not read as a pickup: a round gold or orange shape reads as the tip coin (adw-0045).
- Across-road joints repeat every 32 rows or not at all, and lane dividers every 32 or 64. A shorter period strobes at walking speed (adw-0022).
- Only street roads have lane markings; High Park, The Beaches and the Distillery District have none (adw-0084).
- Road sprites are drawn at 1.2 times the 40 px hit box, with nine sizes from full to half. Each smaller size is redrawn, and is never larger than the size above it (adw-0023, adw-0035).
- The backdrop street ends at a cross street; the user rejected a vanishing-point horizon (adw-0025).
- Each neighbourhood has its own verge colours, landmarks and music loop, with no shared fallback loop: a test fails without one (adw-0038, adw-0043, adw-0047).
- A backdrop does not show its own neighbourhood's name, because the walk's pill names it (adw-0043).
- Archie is usually the pack dog in a choice card picture (adw-0009, [choice cards](../../art/style-guide.md#choice-cards)).
- Card frames and the dog card band do not use neighbourhood colours (adw-0029).
- Each walker wears a different top, so the four read apart at a glance (adw-0013).
- Rectangular button sprites have square lower corners (adw-0288).
- Every dog face is drawn as large as its frame holds, with no size classes (adw-0166).
- When the visible pixels of a Start portrait change, update its bounds in `src/home/startPickerArt.ts`, which centre it in its tile. They join the neutral and happy frames, so a change of expression does not shift the face, and a test fails when they differ from the art (adw-0300).
- Characters and scenery stay pixel art; the top bar's and the modal X's glyphs are SVG. The crash screen's Sound button and the Settings row icons stay raster (adw-0264, [labels and icons](../../art/controls.md#labels-and-icons)).
- Lights attach to sprites by key in `shared/lights.json` and follow the sprite's feet, scale and flip, so a new sprite needs no light code (adw-0050).
- Effects share one loudness for a phone speaker, with a few set louder or quieter by name; music loops share a lower one. Both ship as Ogg and AAC, because no one format plays everywhere (adw-0019, adw-0049, [sound](../../art/style-guide.md#sound)).

### Review

- Mock-ups for a user decision are shown in the conversation, not on the site (adw-0002).

## Limits

- `npm run art:unused` matches names, not calls, so it misses a key that only an ID-built family would load ([art README](../../art/README.md#consistency-checks)).
