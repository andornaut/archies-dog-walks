---
title: Game rules and data
read-when: You change a rule, price, badge, card, player text or a table in src/data
updated: 2026-12-24
---

## Current state

The data files in `src/data/` hold content, weights, prices, tuning and player text; `src/rules/` and `src/runner/` implement the mechanisms they select. Gameplay owns the values and Tech the types and code. `npm run export:data` writes the tables for art's tools. The [gameplay guides](../design/gameplay/README.md) state the current rules by topic, and undecided ideas stay in [ideas](../design/gameplay/ideas.md) alone.

## Decisions

### Data

- Numerals in effect, badge and hint text are filled from the data (adw-0072, adw-0082). A line that states an amount in words needs a text edit when the value changes ([card text](../design/gameplay/player-copy.md#card-text)).
- Shared constants and derived timing and icon sizes have one source, such as `MAX_PACK_DOGS` for the pack size (adw-0119).
- Do not rename an ID in `src/data/ids.ts`, because saves store it. A rename made anyway bumps `SAVE_VERSION` and resets older saves ([save version](../../src/README.md#save-data)). Gameplay owns the lists; a test fails when a list and its table differ (adw-0259).
- `UPGRADE_DRAW_ORDER` lists the upgrades in the order forks draw them. Sorting the upgrade table therefore leaves seeded forks unchanged (adw-0072).
- `moverShare` is not the share of movers on the road (adw-0072). Above 0, every obstacle with an authored movement moves; for lucky finds it is the chance of moving ([types](../../src/data/types/world.ts)).
- A weight of 0 is written out in the neighbourhood's table and means the kind does not appear there (adw-0080).

### Rules the user settled

- A walk aims at about nine minutes (adw-0106).
- Second chance forgives the owner left with the fewest hearts, ties to the dog nearer the front (adw-0106).
- The friendly neighbour's heart passes to the next owner below their maximum when one is full (adw-0106).
- The Fanny pack is a refund: it keeps a spare treat that gives back a heart after a loss (adw-0106).
- Legend of the Leash needs 500 walks, and the badges are split 13 easy, 14 medium and 13 hard (adw-0106).
- Card option names have one to four words (adw-0106).

## Limits

- Phone playtesting, monetization and app-store needs are open ([open questions](../../src/README.md#open-questions)).
