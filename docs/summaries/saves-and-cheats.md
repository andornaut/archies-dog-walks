---
title: Saves and cheats
read-when: You change what is saved, a storage key, a save format, a cheat or Reset save
updated: 2026-12-24
---

## Current state

One JSON save holds the bank, owned items, picks, statistics and the current walk's checkpoint. Earned badges and each device setting have their own keys, all under `archies-dog-walks.`. A walk closed early resumes at the start of its neighbourhood or at its fork; one that cannot resume is banked as heading home. Cheats opens from Menu or Pause and changes the real save. The [save guide](../../src/README.md#save-data) and the [cheats guide](../design/gameplay/cheats.md) hold the details.

## Decisions

### Format

- Before version 1.0, a format change bumps `SAVE_VERSION` and resets older saves, which are kept as a backup; there are no migrations. An added optional field needs no bump, and the resume point has its own version. Compatibility follows the release version ([save version](../../src/README.md#save-data)).
- A save from a newer version is left untouched and forces the update. Offline, the game says that it will install later and starts no walk (adw-0099).
- Badges are kept apart from the save, in Game Kit's earned record. Reset save clears both (adw-0079).
- Each device setting has its own key, so Reset save leaves them alone (adw-0098, adw-0218).

### Cheats

- There is no cheat session. Money and unlocks write to the save. Walks played with cheats bank and can earn badges, but the neighbourhoods a later start skips do not count. Reset save is the way back (adw-0245).
- Add money adds to the bank, during a walk too, and is written at once. The walk's top bar shows the walk's cash, so it does not change (adw-0245).
- Choices made from Start, a starting neighbourhood and Invincible owners, apply to the next walk and clear when it returns to Start (adw-0245).
- A live switch abandons the unfinished neighbourhood without pay and keeps the pack and earlier pay (adw-0242).
- The controls on the Cheats page are the only cheats; the page's address sets up no walk ([adw-0321](../work/adw-0321.md)).
- The FPS counter is a device setting in Settings, not a cheat (adw-0223).
