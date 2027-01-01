---
title: Controls and input
read-when: You add or change a button, tile, switch, gesture, key or its focus, press or refusal look
updated: 2026-12-24
---

## Current state

Game Kit components supply buttons, rows, sliders, holds and press admission; Archie adds the skin, layout and policy. One press admission in `src/pressAdmission.ts` covers the DOM controls and the canvas. During a walk, taps and drags below the top bar steer, and so do the left and right keys. The [control guide](../../art/controls.md) lists every state and exception, and the [gameplay rules](../design/gameplay/rules.md#screen-and-controls) the player-facing behaviour.

## Decisions

### Targets and placement

- A press target is at least 48x48 px even when its face is smaller. Debuff bars, effect wells and an end-screen strip of more than 14 badges are exceptions; six wells must fit beside the cash well and two buttons (adw-0103, [exceptions](../../art/controls.md#scope-and-exceptions)).
- Where neighbouring targets overlap, the nearest centre takes the press. Named pairs have a fixed winner, such as a debuff bar over the walk bar and the slot sign over the Pet shop (adw-0257, [control guide](../../art/controls.md#sizing-and-spacing)).
- In the game, the primary action is bottommost or rightmost. Two actions share a row when both fit with a 16 px gap; otherwise they stack at one width (adw-0145, adw-0257).
- A sole visible action is centred. Hidden actions do not count (adw-0116).

### Press and hold

- A hold of 500 ms on a discrete control fires its action once, and the release then does nothing. Continuous, drag and native editing controls are exempt, and a hold on a card, tile or effect opens its explanation (adw-0150, adw-0159).
- The first separate press after a hold opened a card works. Only the release that belongs to the opening hold is ignored (adw-0195, adw-0212).
- Text in the game cannot be selected, a long press included. Text fields, the manual-copy field and the crash message are exceptions (adw-0113, [navigation](../design/gameplay/rules.md#navigation)).

### Focus, selection and refusal

- A focus ring means keyboard focus and nothing else; a gold outline on the Pet shop building or the slot sign means something is affordable. Pointer and touch focus show none ([focus and press](../../art/controls.md#focus-and-press)).
- Selection and press cues do not blink, pulse, fade or move the layout. Cyan marks selection on lists; the Start picker keeps its yellow face with a check, and its amber press (adw-0282, adw-0293).
- No state relies on colour alone ([style guide](../../art/style-guide.md#contrast)).
- A Settings row keeps one icon in every state; the switch, its word and the slider carry the state (adw-0249).
- Every refusal uses one cue: dark red face with a white label on alternate 80 ms steps, and a step shake, for 320 ms. Reduced motion drops the shake and holds the red, so the refusal still shows (adw-0257).
- A refused control keeps its price, goal or reason visible ([refusal](../../art/controls.md#refusal)).
- An unaffordable Pet shop row is never shown as selected; it is refused and says how much more is needed. The line names the shortfall, not the price, which the row already shows (adw-0104, adw-0233).

### Keyboard

- Arrows, WASD and HJKL move focus; E, F, Enter and Space activate. In a walk the left and right keys of each set steer (adw-0273).
- Choice cards open with no highlight; the first direction key selects (adw-0273).
- Escape dismisses one layer. With nothing open it opens Pause in a walk and Menu on Start; a required choice blocks it (adw-0273, adw-0298).
- Closing an overlay returns focus to the control that opened it. Start remembers the focused control's ID while paused, because redraws replace the element, and leaves focus alone if it has moved since (adw-0183, adw-0246).

### Shared controls

- Build a shared control from its Game Kit component. A control with its own art, such as the speech bubble, uses the same component with the `authored` skin (adw-0253, [skin](../../src/ui/dom/gameButton.ts)).
- One owner draws each press cue. Where Game Kit marks a control as owning its press feedback, the game adds only the tap burst (adw-0318, [panel buttons](../../src/ui/dom/panelButton.ts)).
