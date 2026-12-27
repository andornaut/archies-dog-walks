---
title: Interface rendering
read-when: You add native interface code, styles, fonts, interface art or a crash screen change
updated: 2026-12-24
---

## Current state

Phaser draws the road, backdrops, the Start yard, actors, world effects, Boot's art, Help's pictures and the end-screen and celebration pictures. The controls and text of every ordinary screen, overlay, choice card and the walk HUD are native DOM in the `dom/` folders of `src/home`, `src/hud` and `src/ui`, placed over the canvas in the same logical coordinates. Scenes keep the state, clocks and actions; pure view models feed the DOM views. The [source guide](../../src/README.md#screens-and-ui) names the modules.

## Decisions

### Structure

- Native DOM is the only renderer for ordinary interface; do not add a canvas version beside it (adw-0125).
- Shared pieces have one builder each: the page template, action groups, the title row and the refusal cue. Change the builder, not one screen (adw-0255).
- The Help body, band labels and per-colour lines stay outside the shared text-block renderer, because converting them would move pixels (adw-0255).
- Focus, hold and modal behaviour come from Game Kit. Report a missing option there rather than fork the component (adw-0253).

### Assets

- The native-only chrome keys listed in `src/assets/phaserArt.ts` stay out of the Phaser atlas, so they are not packed or registered twice (adw-0157).
- DOM art loads from one lossless WebP sheet per set of screens, at most 2048 px a side, with separate sheets for disabled and grey copies (adw-0169, [assets](../../src/README.md#assets)).
- Art the build cannot read fails the build. At run time a missing optional canvas key draws a placeholder, and DOM art that is on no sheet stays hidden (adw-0073, [assets](../../src/README.md#assets)).

### Security policy

- The game's styles ship as hashed CSS files, beside the shared `/tokens.css` and `/controls.css`, and scripts set styles only through `element.style`. The build fails on an inline style that it detects and the page's policy blocks, except Phaser's two unused ones listed in `src/tools/headers/inlineStyle.ts`; the home page's own `<style>` is allowed by its hash (adw-0096, [security headers](../../src/README.md#phone)).

### Crash screen

- The crash screen is native DOM outside the canvas and its art is inlined, so it works when Phaser or a sheet has failed (adw-0063, adw-0169).
- Its body font holds the crash strings and printable ASCII, so an error message still renders. The build fails on a missing glyph, and the font keeps its licence text (adw-0164, adw-0171).
- The game's changes to Game Kit's panel geometry live in `src/crash/crash.css` alone (adw-0256).
- It installs after the modules its entry files re-export. Those modules may only declare values, because an error while they run would not be shown (adw-0259).
