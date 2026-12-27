---
title: Walk display and feedback
read-when: You change the walk's top bar, dog cards, notices, hit effects or money and heart labels
updated: 2026-12-24
---

## Current state

`HudScene` shows the walk's top bar (cash, effect wells, Sound and Pause), debuff bars, neighbourhood pill, message strip, dog cards and progress line. A heart change pops by its dog, or above the lead dog in a collision. A money loss pops where it happened; a money gain, or the cash lost when a walk ends early, pops by the cash total. With motion on, each then moves into the total it changes, while the message strip names the cause. The [feedback rules](../design/gameplay/rules.md#feedback) list each cue and the [HUD layout](../../art/layout.md#hudoverlays) its place.

## Decisions

### Top bar

- The walk bar holds Sound and Pause as its only buttons; Help and Settings open from Pause. This leaves room for six effect wells (adw-0128).
- Every top bar uses one layout, `src/ui/topSection.ts`, and one renderer, `src/ui/dom/nativeTopSection.ts` (adw-0117).
- The cash well has a fixed width for five characters, with K and M in capitals, so the effects do not move as cash grows (adw-0129).
- One to five effects centre on the screen. Six centre in their reserved region, because on the screen's centre they would touch the cash well (adw-0280).

### Cards and notices

- Dog cards show the owner's whole name and six heart places in two rows, the most any owner can have (adw-0239).
- Badge lines, hints and the firing line wait in the message strip until shown. Other waiting lines may drop (adw-0070).
- Inside a sentence an owner is named without a picture. The portrait leads the line only when the owner is speaking (adw-0274).
- Notices stay below every modal and its dimming ([HUD layout](../../art/layout.md#hudoverlays)).

### Hits and gains

- A collision's heart, amount and Forgiven cue appear together above the lead dog; the heart change then lands on the affected dog's card (adw-0276).
- A contact debuff shows one ground effect, under the lead dog, and a notice that stays where it appeared (adw-0062).
- Contacts of the same kind in one drawn frame show one cue, so several steps in a frame do not repeat it (adw-0056).
- A choice card names Second chance once, on its plate; the outcome text shows each dog's heart change (adw-0290).
- Bursts stay simple, with no "!" cue mark in an effect (adw-0017, adw-0034). Standing road obstacles carry no marker; a mover shows a warning cue before its first move ([feedback rules](../design/gameplay/rules.md#feedback), [mover cues](../design/gameplay/neighbourhoods.md#moving-hazards)).

### Neighbourhood changes

- The banner and the pill read the route's current place, not its number alone. A Cheats switch changes the neighbourhood without changing the number (adw-0250).

## Limits

- Frame pacing stays as it is. A pacing test cut the slowest frame intervals by about 6%, and the user retired the 10% target (adw-0278).
