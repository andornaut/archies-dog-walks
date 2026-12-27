---
title: Spawn planning
read-when: You change obstacle counts, weights, movement, distractions, random streams or the planner's search
updated: 2026-12-24
---

## Current state

Before each neighbourhood the planner places the requested obstacles, pickups and finds on a road that always leaves a reachable path. It aims for all of them and may omit optional ones down to 90%. It draws from named seeded streams, searches within a fixed budget, and an independent audit checks the result. A fork's choice or a Cheats switch plans in a worker while the walk holds; other plans run on the page. The [planner contract](../design/planner-work.md#contract) holds the rules and the [source guide](../../src/README.md#spawn-planning) the code.

## Decisions

### Placement

- Acceptance needs every request placed, within 75% of the search budget for one attempt, over 72 fixed plans. A plan is released with at least 90% placed and every guarantee kept (adw-0069).
- When a plan misses the target, improve the planner. Do not lower a neighbourhood's spawn rates or thin its movers to pass (adw-0069). The one tuned value is Yonge Street's moving minor obstacles, set so that Rush hour stays inside the budget (adw-0254).
- One of each kind with a positive weight is guaranteed, derived from the weights rather than listed (adw-0072).
- The planner has one path, used by the game, the tests and the simulator. There is no test-only mode, so tests exercise what ships (adw-0254).

### Random streams

- Each purpose draws from its own named stream, so a new draw does not shift the others (adw-0254).
- A change to streams or draw order changes the road of a saved walk. Treat it as a save format change (adw-0254).
- Prepared data is frozen once, so a write to it raises an error (adw-0068).

### Planning off the page

- A fork or a live switch plans in a worker, because planning on the page froze it for up to 1.3 seconds. The latest request wins, and the page plans when the worker is missing or fails (adw-0247).
- Slicing the search across frames would rewrite the search loop. Planning ahead would plan every road the player might pick, from state that can still change (adw-0247).
- The first neighbourhood is planned on the page. A worker shortened the freeze but made the wait from tap to play about twice as long (adw-0267).
- Cheats draws the new selection before it starts the switch, so the press shows at once (adw-0244).

### Distractions

- Distractions are the neighbourhood's own one-lane hazards on foot, or ambient walkers where it has none, seen in the edge lanes or at the road's edge. Only art with a walk, hop or run tag is used, which leaves out the gardener and others drawn pushing, but not the stroller (adw-0080, [distractions](../../src/README.md#the-walk)).
- A distraction that cannot be placed safely retries along its stretch, and is skipped if no row is clear. Forks and live switches clear those of the old road (adw-0265).

## Limits

- The omission rule meets the target by measurement on the acceptance plans; nothing in its structure guarantees it for every seed (adw-0068).
