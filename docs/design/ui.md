# UI

Ordinary screens, overlays, choice cards and the walk HUD render as native DOM views on game-kit's shared UI modules; Phaser draws the road, backdrops, actors, world effects, Boot's art and Help's illustrations, and art only the native interface draws ships outside the Phaser atlas. The [Art layout guide](../../art/layout.md) owns exact UI measurements, including target sizes, compact HUD exceptions, spacing, modal families, close controls and the physical-top loading strip. Text on a backing centres on its visible ink. Required file failures show the shared error with Retry.

Under a modal the whole background, top controls included, is dimmed and inactive. Detail and inspection modals show the entity name as the title, add information in the body and keep their corner X. Their footer uses Back when returning to a parent page and Close when standalone. A sole visible footer action is centred. Settings is a full-screen page with Back. Confirmations name their actions, such as Cancel and Buy. Primary actions sit bottommost or rightmost.

Back restores the immediate invoking view. Help and Logbook opened from Menu return to that
same Menu; pages opened from Pause leave the walk paused until Resume. Close, X, Escape and
outside dismissal leave one layer when dismissal is allowed. A tap in the letterbox counts as an
outside tap. Archie's [full-screen page rule](../summaries/navigation-modals-and-pages.md)
uses Back, Escape or system Back to return. Previous only changes the page within a view.
Restore focus to the invoking control when available, and keep required choices nondismissible.

The Sound button uses distinct audible and muted glyphs and exposes its state to assistive
technology. Settings offers an Install button until the game is installed.
Activating it opens the browser prompt or instructions. Recovery buttons use the same action
for a tap, key activation or hold. Developer Copy keeps the crash screen open and Reload
reloads the page.

Settings and Cheats use one switch row layout. The state label sits below the switch on the
same centre. Descriptions wrap at words in the available row width, using the wider of the two
state labels to reserve space for the control stack. Ordinary action labels share a fixed
2.25× title-font role. The top bar centres visible effect wells on the screen when they fit.
A full six-well row centres in its reserved region.

Selection and press change a control's fill at once, without a colour transition. Tabs and the
Cheats neighbourhood choices are cyan while pressed or selected, Start's tiles amber while
pressed and yellow once picked, and standard buttons forest while pressed, sinking 2px. A pressed
choice card sinks 2px with no fill. [Focus and press](../../art/controls.md#focus-and-press) lists
every control's cues. Keyboard focus shows only a focus ring, cyan except on
Settings and Cheats rows, where it is ink, directly outside the control's
visible edge, or inside it where the screen edge would cut it or the control is itself a dialog or
scrolling region; pointer and touch focus show none.

Decisions and reasons: [Controls and input](../summaries/controls-and-input.md), [Interface rendering](../summaries/interface-rendering.md), [Navigation, modals and pages](../summaries/navigation-modals-and-pages.md), [Text and layout](../summaries/text-and-layout.md).

Reference: [Screens and UI](../../src/README.md#screens-and-ui), [Assets](../../src/README.md#assets), [Phone](../../src/README.md#phone).
