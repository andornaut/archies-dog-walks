# UI

Ordinary screens, overlays, choice cards and the walk HUD render as native DOM views on game-kit's shared UI modules; Phaser draws the road, backdrops, actors, world effects, Boot's art and Help's illustrations, and art only the native interface draws ships outside the Phaser atlas. The [Art layout guide](../../art/layout.md) owns exact UI measurements, including target sizes, compact HUD exceptions, spacing, modal families, close controls and the physical-top loading strip. Text on a backing centres on its visible ink. Required file failures show the shared error with Retry.

Under a modal the whole background, top controls included, is dimmed and inactive. Detail and inspection modals show the entity name as the title, add information in the body and keep their corner X. Their footer uses Back when returning to a parent page and Close when standalone. A sole visible footer action is centred. Settings is a full-screen page with Back. Confirmations keep their existing action labels, such as Cancel and Buy. Primary actions sit bottommost or rightmost.

Back restores the immediate invoking view. Help and Logbook opened from Menu return to that
same Menu; pages opened from Pause leave the walk paused until Resume. Close, X, Escape and
outside dismissal leave one layer when dismissal is allowed. A tap in the letterbox dismisses the
top modal if it allows outside dismissal. Archie's [full-screen page rule](../summaries/navigation-modals-and-pages.md)
uses Back, Escape or system Back to return. Previous only changes the page within a view.
Restore focus to the invoking control when available, and keep required choices nondismissible.

The Sound button uses distinct audible and muted glyphs and exposes its state to assistive
technology. Settings offers an Install button while the app is eligible for installation.
Activating it opens the browser prompt or instructions. Recovery buttons use the same action
for a tap, key activation or hold. Developer Copy keeps the crash screen open and Reload
restarts it. A pressed choice highlights its title band. Required choices retain their existing
gesture and dismissal rules.

Settings and Cheats use one switch row layout. The state label sits below the switch on the
same centre. Descriptions wrap at words in the available row width, using the wider of the two
state labels to reserve space for the control stack. Ordinary action labels share a fixed
2.25× title-font role. The top bar centres visible effect wells on the screen when they fit.
A full six-well row centres in its reserved region.

Selectable controls apply the cyan fill directly, without a colour transition or movement.
A press uses the same fill as selection. Keyboard focus shows only a cyan focus ring directly
outside the control's visible edge, or inside it where a scrolling list or the screen edge
would cut it; pointer and touch focus show none. Input admission, focus and refusal retain
their own roles.

Decisions and reasons: [Controls and input](../summaries/controls-and-input.md), [Interface rendering](../summaries/interface-rendering.md), [Navigation, modals and pages](../summaries/navigation-modals-and-pages.md), [Text and layout](../summaries/text-and-layout.md).

Reference: [Screens and UI](../../src/README.md#screens-and-ui), [Assets](../../src/README.md#assets), [Phone](../../src/README.md#phone).
