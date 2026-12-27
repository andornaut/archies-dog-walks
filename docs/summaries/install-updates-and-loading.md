---
title: Install, updates and loading
read-when: You change the first install, updates, offline play, shipped files, a loading bar, the home page or analytics
updated: 2026-12-24
---

## Current state

The first visit to the game page downloads the complete build for the device, verifies it and only then starts the game, which plays offline from then on. The build ships as compressed group archives. Later launches play the installed build at once, look for a newer one and stage it in the background. A finished stage is offered as Update now, or switches in the next time the page loads. Game Kit owns the mechanism; `src/pwa/` and `src/tools/pwa/` supply the policy, described in the [source guide](../../src/README.md#phone).

## Decisions

### Install and update

- The game does not play from the network: the first install is complete and verified before play (adw-0168, [adw-0324](../work/adw-0324.md)).
- Update checks run on existing events, such as startup, resume, reconnecting, return to Start and entry to play, not at a fixed interval (adw-0231).
- An update activates silently when the page loads, before the save is read. Until then it waits for Update now, which can appear anywhere in play and saves first (adw-0110, adw-0168). An update that a newer save requires switches without asking (adw-0099).
- A failed background update does not interrupt play or show an error; it is retried while the page stays visible and at the next check (adw-0168).
- An offer that is no longer valid closes and returns focus (adw-0209).
- A hard refresh recovers to Start, or to an unfinished walk, without downloading the archives again (adw-0299).

### Shipped files

- Files that change together share a group, so an update fetches few archives. A file with no group fails the build, so a new kind of file gets one on purpose (adw-0243).
- A device installs the sounds of one codec only (adw-0243).
- A file also ships loose only when startup, offline behaviour or the site needs it (adw-0243).
- A build from a clean commit uses that commit as its build ID, so a deployed build can be matched to its source (adw-0285).
- The host must serve the bytes unchanged, because the installer verifies every file ([host](../../src/README.md#phone)).

### Loading

- The bar shows only for a load the player waits for; background downloads show none (adw-0094, adw-0095).
- One strip, 3 CSS px high at the physical top of the page, serves every such load (adw-0127).
- A required file that fails shows Loading failed with Retry, and one Retry resumes the install. Missing optional canvas art shows a placeholder instead (adw-0127, adw-0137).

### Site and privacy

- The playable game carries no analytics; the home page may (adw-0149). Analytics must be written into the page: the host must serve the built bytes unchanged, so it injects no beacon ([delivery](../reference/delivery.md)).
- The home page puts Play before Install, has no navigation or footer, and has no public tuning or gallery page (adw-0286).
- Art that the home page names ships under its original URL as well as in the game's files ([development](../reference/development.md)); other art does not get a second loose copy (adw-0170).
