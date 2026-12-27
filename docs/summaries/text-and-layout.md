---
title: Text and layout
read-when: You place or size text, labels, tiles, rows or gaps on a game screen
updated: 2026-12-24
---

## Current state

Screens are laid out on a 360x560 logical grid from the numbers in `src/data/layout.ts` and `src/data/layout/`. Text uses the game's own bitmap fonts, also built as web fonts, at a fixed scale per role; the neighbourhood banner's name alone grows to fill its room. Layout code measures visible ink, then sizes the box around it. The [layout guide](../../art/layout.md) owns measurements, the [typography table](../../art/style-guide.md#typography) the text roles, and the game's own player strings live in `src/data/`. Shared crash, install, update, graphics status and FPS words come from Game Kit.

## Decisions

### Text size

- Text never shrinks to fit. Grow the box, wrap at a word, scroll, or reword the string in the data (adw-0052, adw-0143).
- Body text is at least twice the font's native size, with two exceptions: the dog card's owner name at 1.75 times, and the "Walk more dogs!" sign at 1.12 times, because a taller sign was rejected (adw-0142, [HUD layout](../../art/layout.md#hudoverlays)).
- The game keeps Tiny5 for body and Silkscreen for titles; it takes no shared font family (adw-0010, adw-0090).
- An owner's name does not break inside a word. The dog card shows it whole on one line under the portraits, and Results wraps it at spaces (adw-0178, adw-0239).
- Status sentences in detail cards wrap as one paragraph with normal line spacing (adw-0224).

### Centring

- A label on a backing is centred by its visible ink, not its font box; flowing text keeps its own alignment. Use the shared helpers rather than place a label by hand (adw-0118).
- A spare odd row goes below the ink (adw-0257). Ordinary action buttons and Start walk centre on the whole painted face; other backed labels centre on the flat fill ([backed labels](../../art/layout.md#backed-labels)).
- Display headings centre on the letters without their drop shadow, because the shadow is an effect (adw-0257).
- A speech bubble grows by 2 rows rather than let letters or a name pill touch its rim (adw-0260).

### Gaps and pictures

- Gaps between controls come from the button gap tokens: 16 side by side, 8 stacked and in tile grids, 24 between small buttons. Named exceptions stay in the [control guide](../../art/controls.md#sizing-and-spacing) (adw-0093, adw-0257).
- Section headings on the Pet shop and Logbook pages start at x = 8, the same edge as the rows below; the page title is centred (adw-0257, [layout guide](../../art/layout.md#page-boundsalignment)).
- Pages keep the scrollbar's room free even when a list fits, so rows do not move when it starts to scroll ([layout guide](../../art/layout.md#page-boundsalignment)).
- Principal pictures use the layout projection and fill their wells at fractional screen scales. Small incidental badges keep whole authored pixels (adw-0182, adw-0197).
- Walker tiles and unowned gear tiles put the name or price in a strip at the foot, so it does not cover the picture; owned gear shows only its icon (adw-0172, adw-0293).
- Detail cards place the portrait left and wrap the text at the card's right margin (adw-0193, adw-0217).
- Settings fits its five rows without scrolling, with the version, graphics status and Copy diagnostics on their own full-size lines below them (adw-0309, [layout guide](../../art/layout.md#settings-and-cheats-pages)).
- A Settings switch stays in place when its state word changes, and its description keeps the same wrap, because the row reserves room for the widest word (adw-0311, adw-0315).
- The Logbook's Dogs tab puts each portrait in one column and the name above short count phrases in the other, so a phrase reads whole and wraps within its column (adw-0317).
- Content separators have 12 px of clear space on each side, measured from the visible content; Settings narrows both sides equally when its rows need the room (adw-0313, adw-0316, [layout guide](../../art/layout.md#settings-and-cheats-pages)).

## Limits

- On a new save the owner at the gate stands mostly behind the speech bubble. The user accepted this with the shorter yard (adw-0172).
