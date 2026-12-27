---
title: Navigation, modals and pages
read-when: You add or change a screen, menu, dialog, page, or how Back, Close or Escape leaves one
updated: 2026-12-24
---

## Current state

Start is home. Its Menu opens Cheats, Help, Logbook and Settings; the Pet shop opens from Start. During a walk the same place in the top bar holds Pause. Those five destinations are frameless pages under a live top bar. Everything else that opens over a screen is a modal, which dims and disables all of it. Back returns to the view that opened the current one; cancelling End the walk? resumes the walk or its fork card. The [navigation rules](../design/gameplay/rules.md#navigation) hold the full behaviour and the [modal layout](../../art/layout.md#modals) the geometry.

## Decisions

### Menus

- Pause shows only while play can be paused; Menu shows elsewhere. Both are one modal with alphabetical entries, and Back to title just above the primary button where it applies (adw-0124, adw-0135, adw-0165).
- Exit shows only in an installed window that a script can close, so leaving never navigates to another page. Menu has no Quit, because Exit does that (adw-0165).
- The platform's Back on Start asks "Quit?" with Exit and Cancel. If leaving fails, Start stays usable (adw-0294).

### Pages

- A page sits at the same level as the top bar, whose controls keep working over it. It leaves by Back, Escape or the system Back; a tap outside the page does nothing (adw-0262).
- Help pages show framed, full-size crops of the game with a caption. They are frozen, except page 1's drag loop while motion is on. The dots only count pages (adw-0167, adw-0257, adw-0261).
- Settings and Cheats return to the Menu or Pause that opened them, with a walk still paused (adw-0183, adw-0210).
- Settings offers Install to the left of Back until the game is installed; Back is then centred alone (adw-0305).
- Settings shows whether graphics run on hardware or software, or Unknown when the browser does not say. Copy diagnostics copies only when pressed, sends nothing and shows no success message. When the clipboard refuses, the text appears selected in a field to copy by hand (adw-0304, adw-0306).

### Modals

- A modal dims the whole background, top bar included, once and evenly, and makes it inactive. The background stays painted, and nested modals do not darken it more (adw-0144, adw-0155, adw-0156).
- A dismissible modal closes one layer by its corner X, its footer, Escape or a tap outside, letterbox bars included. The closing tap does nothing else (adw-0138, adw-0229).
- A confirmation has no extra Close, because its cancelling button already dismisses it (adw-0151, adw-0205).
- A required choice, required loading and a required update cannot be dismissed ([navigation](../design/gameplay/rules.md#navigation)).
- The footer says Back when the modal returns to a parent page, Close when it stands alone and Cancel on most confirmations. Pause says Resume, and End the walk? says Keep walking ([adw-0319](../work/adw-0319.md), [navigation](../design/gameplay/rules.md#navigation)).
- Ordinary modals use one of two widths, Large 328 or Medium 264, and measured height. Short details use Medium only when the full text fits (adw-0131, adw-0140).
- A modal targets the middle of the full screen and is then clamped to its safe area; it does not cover the top bar ([modal layout](../../art/layout.md#modals)).

### Purchases and results

- Start and the Pet shop share one item card. Cancel and Buy appear only when the item can be bought, with no second confirmation; Buy checks the price again (adw-0201, adw-0220).
- End the walk? always shows the cash kept. It adds the cash lost and the neighbourhoods left only when there are any (adw-0085).
- Back on that question returns to the fork card when the fork asked it (adw-0106).
- Reset save is disabled when there is no progress to clear (adw-0218).
- A notice shows alone in the walker's bubble, in two lines at most, so the bubble stays clear of the walker (adw-0102).
- The install suggestion skips Firefox on desktop, which cannot install the game (adw-0089).
