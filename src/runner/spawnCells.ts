import { itemAt, partitionPoint, removeItem } from "@andornaut/game-kit/runtime/arrays";

import { laneMask } from "../layout/index.ts";
import { alternativeLanesOpen, type LaneAlternativeBlock } from "./laneAlternatives.ts";
import type { LaneSpan, MoverPath } from "./movers.ts";
import { moverReservationsMayShare } from "./moverSpots.ts";
import type { FeasibilityWitness } from "./spawnFeasibilityDiagnostics.ts";
import {
  addLanes,
  type BlockingPlace,
  blockingSpan,
  type Cell,
  type Footprint,
  laneTotal,
  moverMayTake,
  openStretches,
  packFitsOnPath,
  packGap,
  PATH_MOST_LANES,
  type PathChange,
  type SpawnPlan,
  type SpawnQuota,
} from "./spawning.ts";

// Every block kept: its first row, the last row whose window and the last whose gap it
// overlaps, and its lanes.
interface Block extends LaneAlternativeBlock {
  covered: number;
  dart: boolean;
  lastGap: number;
  lastRow: number;
  row: number;
}

// How tryBlock tries a block: as a dart's sweep where dart is set and a wall otherwise, kept where
// keep is set and it is admitted, checking every row's open lanes where wholeZone is set and only
// the rows it blocks otherwise, each stretch of road open in complete mode only, and a reactive
// mover's alternative or occupancy lane masks where given.
export interface BlockTrial {
  readonly alternatives?: readonly number[] | undefined;
  readonly dart?: boolean;
  readonly keep?: boolean;
  readonly mode?: "complete" | "partial";
  readonly occupancy?: readonly number[] | undefined;
  readonly wholeZone?: boolean;
}

// A placement the lane board cannot retain: it lacks its compiled request or placement, or it
// extends past the zone's rows.
export class SpawnRetentionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SpawnRetentionError";
  }
}

// The lanes the lane-blocking spawns block in each row's window and in the gap after it, the
// blocks kept, and the rows wide ones' hit boxes are on. pathHeld is the lanes the path keeps
// clear in each row's window and gap, a row for each of the zone's rows.
export class LaneBlocks {
  private readonly blocks: Block[] = [];
  private readonly blocked: Int32Array;
  private readonly gapBlocked: Int32Array;
  // The lanes darts block in each row's window, and the lanes every other lane-blocking spawn does.
  private readonly dartBlocked: Int32Array;
  private readonly wallBlocked: Int32Array;
  // What a trial block overwrote, by row, to undo it.
  private readonly blockedBefore: Int32Array;
  private readonly gapBefore: Int32Array;
  private readonly dartBefore: Int32Array;
  private readonly wallBefore: Int32Array;
  private readonly pathHeld: Int32Array;
  private readonly plan: SpawnPlan<string>;
  private readonly spacing: number;
  // Rows a wide lane-blocking spawn's hit box is on.
  private readonly wideRows: Uint8Array;

  constructor(plan: SpawnPlan<string>, spacing: number, pathHeld: Int32Array) {
    const rowCount = pathHeld.length;
    this.blocked = new Int32Array(rowCount);
    this.gapBlocked = new Int32Array(rowCount);
    this.dartBlocked = new Int32Array(rowCount);
    this.wallBlocked = new Int32Array(rowCount);
    this.blockedBefore = new Int32Array(rowCount);
    this.gapBefore = new Int32Array(rowCount);
    this.dartBefore = new Int32Array(rowCount);
    this.wallBefore = new Int32Array(rowCount);
    this.pathHeld = pathHeld;
    this.plan = plan;
    this.spacing = spacing;
    this.wideRows = new Uint8Array(rowCount);
  }

  // The lanes the path holds on a row (pathHeldLanes), as a lane mask.
  heldAt(row: number): number {
    return this.pathHeld[row] ?? 0;
  }

  // A footprint's refusal for leaving the zone's rows or crossing the path, checking only the
  // immutable path and authored row extent.
  pathRefusal(cell: Cell, footprint: Footprint): FeasibilityWitness | undefined {
    const rowCount = this.pathHeld.length;
    const { lastGap, lastRow } = blockingSpan(this.plan, this.spacing, cell.row, footprint.rows);
    if (lastRow >= rowCount || lastGap >= rowCount - 1) {
      return { intrinsic: true, rule: "outside-rows" };
    }
    const covered = laneMask(cell.lane, footprint.lanes);
    for (let row = cell.row; row <= Math.max(lastRow, lastGap); row++) {
      if (((this.pathHeld[row] ?? 0) & covered) !== 0) {
        return { intrinsic: true, row, rule: "path" };
      }
    }
    return undefined;
  }

  // Blocks the footprint's lanes and returns the refusal, or undefined when they keep clear of
  // the path, leave minOpenLanes open in every window and gap they block and leave each stretch
  // of road open in every window they block (openStretches), counting them as a dart's sweep
  // where the trial is a dart's and as a wall otherwise. Undoes the block unless the trial keeps
  // it and it is admitted.
  tryBlock(trial: BlockTrial, cell: Cell, footprint: Footprint): FeasibilityWitness | undefined {
    const { blocked, gapBlocked, plan } = this;
    const { laneCount, minOpenLanes } = plan;
    const {
      alternatives,
      dart = false,
      keep = false,
      mode = "complete",
      occupancy,
      wholeZone,
    } = trial;
    const offPath = this.pathRefusal(cell, footprint);
    if (offPath !== undefined) {
      return offPath;
    }
    const { lastGap, lastRow } = blockingSpan(plan, this.spacing, cell.row, footprint.rows);
    const covered = laneMask(cell.lane, footprint.lanes);
    const swept = dart ? this.dartBlocked : this.wallBlocked;
    const sweptBefore = dart ? this.dartBefore : this.wallBefore;
    for (let row = cell.row; row <= lastRow; row++) {
      this.blockedBefore[row] = blocked[row] ?? 0;
      addLanes(row, covered, blocked);
      sweptBefore[row] = swept[row] ?? 0;
      addLanes(row, covered, swept);
    }
    for (let row = cell.row; row <= lastGap; row++) {
      this.gapBefore[row] = gapBlocked[row] ?? 0;
      addLanes(row, covered, gapBlocked);
    }
    const trialBlock: Block = {
      alternatives,
      covered,
      dart,
      lastGap,
      lastRow,
      occupancy,
      row: cell.row,
    };
    const exclusive =
      alternatives !== undefined ||
      occupancy !== undefined ||
      this.blocks.some(
        (block) => block.alternatives !== undefined || block.occupancy !== undefined,
      );
    let refusal: FeasibilityWitness | undefined;
    if (!exclusive) {
      for (let row = cell.row; refusal === undefined && row <= lastRow; row++) {
        const enoughLanes = laneCount - laneTotal(blocked[row] ?? 0) >= minOpenLanes;
        if (
          !enoughLanes ||
          (mode === "complete" &&
            !openStretches(laneCount, this.wallBlocked[row] ?? 0, this.dartBlocked[row] ?? 0))
        ) {
          refusal = { row, rule: enoughLanes ? "open-stretches" : "open-lanes" };
        }
      }
      for (let row = cell.row; refusal === undefined && row <= lastGap; row++) {
        if (laneCount - laneTotal(gapBlocked[row] ?? 0) < minOpenLanes) {
          refusal = { gap: true, row, rule: "open-lanes" };
        }
      }
    }
    if (refusal === undefined && exclusive) {
      refusal = this.alternativesRefusal(mode, [...this.blocks, trialBlock]);
    } else if (refusal === undefined && wholeZone === true) {
      refusal = this.openLanesRefusal(mode);
    }
    if (refusal === undefined && keep) {
      this.blocks.push(trialBlock);
    }
    if (refusal !== undefined || !keep) {
      for (let row = cell.row; row <= lastRow; row++) {
        blocked[row] = this.blockedBefore[row] ?? 0;
        swept[row] = sweptBefore[row] ?? 0;
      }
      for (let row = cell.row; row <= lastGap; row++) {
        gapBlocked[row] = this.gapBefore[row] ?? 0;
      }
    }
    return refusal;
  }

  // Retained individual reservations are already certified. Their partial union
  // can fail openStretches until all retained blocks have been rehydrated.
  retainBlock(
    cell: Cell,
    footprint: Footprint,
    dart = false,
    alternatives?: readonly number[],
    occupancy?: readonly number[],
  ): void {
    const { lastGap, lastRow } = blockingSpan(this.plan, this.spacing, cell.row, footprint.rows);
    if (cell.row < 0 || lastRow >= this.pathHeld.length || lastGap >= this.pathHeld.length - 1) {
      throw new SpawnRetentionError("Retained block exceeds zone rows");
    }
    const covered = laneMask(cell.lane, footprint.lanes);
    const swept = dart ? this.dartBlocked : this.wallBlocked;
    for (let row = cell.row; row <= lastRow; row++) {
      addLanes(row, covered, this.blocked);
      addLanes(row, covered, swept);
    }
    for (let row = cell.row; row <= lastGap; row++) {
      addLanes(row, covered, this.gapBlocked);
    }
    this.blocks.push({ alternatives, covered, dart, lastGap, lastRow, occupancy, row: cell.row });
  }

  // The first row without minOpenLanes open in its window or gap, or, in complete mode, without
  // each stretch of road open (openStretches), or undefined when every row keeps them. Removal can
  // expose a stretch covered entirely by darts, including rows away from a newly inserted
  // candidate, so this checks the complete trial union.
  openLanesRefusal(mode: "complete" | "partial" = "complete"): FeasibilityWitness | undefined {
    if (
      this.blocks.some((block) => block.alternatives !== undefined || block.occupancy !== undefined)
    ) {
      return this.alternativesRefusal(mode, this.blocks);
    }
    const { laneCount, minOpenLanes } = this.plan;
    for (let row = 0; row < this.pathHeld.length; row++) {
      const walls = this.wallBlocked[row] ?? 0;
      const darts = this.dartBlocked[row] ?? 0;
      const windowOpen = laneCount - laneTotal(walls | darts) >= minOpenLanes;
      const gapOpen = laneCount - laneTotal(this.gapBlocked[row] ?? 0) >= minOpenLanes;
      if (
        !windowOpen ||
        !gapOpen ||
        (mode === "complete" && !openStretches(laneCount, walls, darts))
      ) {
        return {
          gap: !gapOpen,
          row,
          rule: windowOpen && gapOpen ? "open-stretches" : "open-lanes",
        };
      }
    }
    return undefined;
  }

  private alternativesRefusal(
    mode: "complete" | "partial",
    blocks: readonly Block[],
  ): FeasibilityWitness | undefined {
    const { laneCount, minOpenLanes } = this.plan;
    for (let row = 0; row < this.pathHeld.length; row++) {
      const window = blocks.filter((block) => row >= block.row && row <= block.lastRow);
      const gap = blocks.filter((block) => row >= block.row && row <= block.lastGap);
      const gapOpen = alternativeLanesOpen(laneCount, minOpenLanes, false, gap);
      if (!gapOpen || !alternativeLanesOpen(laneCount, minOpenLanes, mode === "complete", window)) {
        const windowOpen = gapOpen && alternativeLanesOpen(laneCount, minOpenLanes, false, window);
        return { gap: !gapOpen, row, rule: windowOpen ? "open-stretches" : "open-lanes" };
      }
    }
    return undefined;
  }

  // The block kept last.
  latest(): Block {
    return itemAt(this.blocks, this.blocks.length - 1);
  }

  // Drops a block kept, and recomputes the lanes blocked in the windows and gaps it overlapped
  // from the blocks still kept, including the separate wall and dart masks.
  remove(block: Block): void {
    removeItem(block, this.blocks);
    const first = block.row;
    const last = Math.max(block.lastRow, block.lastGap);
    this.blocked.fill(0, first, last + 1);
    this.gapBlocked.fill(0, first, last + 1);
    this.dartBlocked.fill(0, first, last + 1);
    this.wallBlocked.fill(0, first, last + 1);
    for (const kept of this.blocks) {
      for (let row = Math.max(first, kept.row); row <= Math.min(last, kept.lastRow); row++) {
        addLanes(row, kept.covered, this.blocked);
        addLanes(row, kept.covered, kept.dart ? this.dartBlocked : this.wallBlocked);
      }
      for (let row = Math.max(first, kept.row); row <= Math.min(last, kept.lastGap); row++) {
        addLanes(row, kept.covered, this.gapBlocked);
      }
    }
  }

  // The longest run of rows through row whose windows leave any one of span's lanes unblocked.
  clearRun(span: LaneSpan, row: number): number {
    const { blocked } = this;
    let best = 0;
    for (let lane = span.first; lane < span.first + span.count; lane++) {
      const bit = 1 << lane;
      let run = 1;
      for (let r = row - 1; r >= 0 && ((blocked[r] ?? 0) & bit) === 0; r--) {
        run += 1;
      }
      for (let r = row + 1; r < blocked.length && ((blocked[r] ?? 0) & bit) === 0; r++) {
        run += 1;
      }
      best = Math.max(best, run);
    }
    return best;
  }

  // Whether no wide spawn's hit box is on rows first to last or a row either side of them.
  clearOfWide(first: number, last: number): boolean {
    return !this.wideRows.subarray(Math.max(0, first - 1), last + 2).includes(1);
  }

  // Marks rows first to last as a wide spawn's (1) or as no longer one's (0).
  markWide(value: 0 | 1, first: number, last: number): void {
    this.wideRows.fill(value, first, last + 1);
  }

  // Saves the blocks kept, the lanes they block and the wide rows, and returns what puts them
  // back, including each wall and dart sweep.
  save(): () => void {
    const blocks = [...this.blocks];
    const arrays = [
      this.blocked,
      this.gapBlocked,
      this.dartBlocked,
      this.wallBlocked,
      this.wideRows,
    ];
    const copies = arrays.map((array) => array.slice());
    return () => {
      arrays.forEach((array, i) => {
        array.set(itemAt(copies, i));
      });
      this.blocks.splice(0, this.blocks.length, ...blocks);
    };
  }
}

// The lane-blocking spawns placed so far, and every place each mover stands, by distance, which
// the pack must fit between along the path (packFitsOnPath). Two places with more road between
// them than the widest pack gap always fit the pack, so a place is checked only against those
// within longest, the longest length placed, and that gap.
export class PlacedPlaces {
  private readonly changes: readonly PathChange[];
  private longest = 0;
  private readonly places: BlockingPlace[] = [];
  private readonly plan: SpawnPlan<string>;
  private readonly widestGap: number;

  constructor(plan: SpawnPlan<string>, changes: readonly PathChange[]) {
    this.changes = changes;
    this.plan = plan;
    this.widestGap = packGap(plan, PATH_MOST_LANES);
  }

  add(place: BlockingPlace): void {
    const { places } = this;
    places.splice(
      partitionPoint((other) => other.distance < place.distance, places),
      0,
      place,
    );
    this.longest = Math.max(this.longest, place.length);
  }

  // A place's refusal for leaving the pack no room between it and a place placed, or undefined
  // when the pack fits between it and every one.
  refusal(place: BlockingPlace): FeasibilityWitness | undefined {
    const { places } = this;
    const from = place.distance - this.longest - this.widestGap;
    const to = place.distance + Math.max(0, place.length) + this.widestGap;
    for (let i = partitionPoint((other) => other.distance < from, places); i < places.length; i++) {
      const other = itemAt(places, i);
      if (other.distance > to) {
        return undefined;
      }
      if (!packFitsOnPath(this.plan, this.changes, place, other)) {
        return { contributors: [other], rule: "pack-gap" };
      }
    }
    return undefined;
  }

  // A mover's refusal for leaving the pack no room between two of its own stands.
  selfRefusal(stands: readonly BlockingPlace[]): FeasibilityWitness | undefined {
    const fits = stands.every((stand, index) =>
      stands
        .slice(index + 1)
        .every((other) => packFitsOnPath(this.plan, this.changes, stand, other)),
    );
    return fits ? undefined : { intrinsic: true, rule: "pack-gap" };
  }

  // A mover's stands' refusal, checking its own pairs before pairs with the places placed.
  standsRefusal(stands: readonly BlockingPlace[]): FeasibilityWitness | undefined {
    const own = this.selfRefusal(stands);
    if (own !== undefined) {
      return own;
    }
    for (const stand of stands) {
      const refusal = this.refusal(stand);
      if (refusal !== undefined) {
        return refusal;
      }
    }
    return undefined;
  }

  remove(place: BlockingPlace): void {
    removeItem(place, this.places);
  }

  // Saves the places and their search bound.
  save(): () => void {
    const places = [...this.places];
    const longest = this.longest;
    return () => {
      this.places.splice(0, this.places.length, ...places);
      this.longest = longest;
    };
  }
}

// Which lanes of each row the zone's spawns take or hold, as lane masks, and how many free cells
// are left. reserved is how many of them are kept for the one-cell spawns and moving prizes still
// to place, which are never skipped.
export class SpawnCells {
  reserved: number;
  // Lanes a dart holds.
  private readonly dartHeld: Int32Array;
  // Lanes taken by a standing spawn: a lane-blocking standing spawn may take a cell a mover
  // holds where no mover's body comes (bodyRefusal), and a dart then sets off
  // over or past it.
  private readonly heldByStanding: Int32Array;
  private readonly moverBlockingStanding: Int32Array;
  private left: number;
  // Lanes a mover holds, a dart or any other: lifting a standing spawn never frees them.
  private readonly moverHeld: Int32Array;
  // Lanes a mover other than a dart holds, which no rider takes.
  private readonly otherMoverHeld: Int32Array;
  // Lanes a mover other than a dart or a lane-blocking rider holds: a lane-blocking rider may take
  // one another such rider holds, where their hit boxes never meet (ridersMeet).
  private readonly stepperHeld: Int32Array;
  // Lanes a moving prize holds, which a spawn a mover may pass over still keeps off.
  private readonly prizeHeld: Int32Array;
  // Lanes where a mover may end a move and stand, which no spawn that blocks no lane takes but
  // one marked moversRestOn.
  private readonly restHeld: Int32Array;
  // Lanes taken by any spawn.
  private readonly taken: Int32Array;

  constructor(rowCount: number, laneCount: number, reserved: number) {
    this.reserved = reserved;
    this.dartHeld = new Int32Array(rowCount);
    this.heldByStanding = new Int32Array(rowCount);
    this.moverBlockingStanding = new Int32Array(rowCount);
    this.left = rowCount * laneCount;
    this.moverHeld = new Int32Array(rowCount);
    this.otherMoverHeld = new Int32Array(rowCount);
    this.stepperHeld = new Int32Array(rowCount);
    this.prizeHeld = new Int32Array(rowCount);
    this.restHeld = new Int32Array(rowCount);
    this.taken = new Int32Array(rowCount);
  }

  // Whether taking cells more free cells still leaves those reserved.
  leavesRoom(cells: number): boolean {
    return this.left - cells >= this.reserved;
  }

  // How many of cells are on the zone's rows and not yet taken.
  untaken(cells: readonly Cell[]): number {
    const { taken } = this;
    return cells.filter(
      ({ lane, row }) =>
        row >= 0 && row < taken.length && ((taken[row] ?? 0) & laneMask(lane, 1)) === 0,
    ).length;
  }

  // The lanes of a row a standing spawn of a quota may not take: a lane-blocking one, those
  // another standing spawn holds; one a mover may pass over, those and a moving prize's; any
  // other, every lane taken. One that blocks no lane also may not take a mover's resting spots,
  // unless a mover may rest on it.
  heldFor(row: number, quota: SpawnQuota<string>): number {
    if (quota.blocksLane) {
      return this.heldByStanding[row] ?? 0;
    }
    const held =
      quota.moversPassOver === true
        ? (this.heldByStanding[row] ?? 0) | (this.prizeHeld[row] ?? 0)
        : (this.taken[row] ?? 0);
    return quota.moversRestOn === true ? held : held | (this.restHeld[row] ?? 0);
  }

  // Whether a mover of a motion may take the cell (moverMayTake).
  isFree(motion: MoverPath["motion"], lane: number, row: number, passRiders = false): boolean {
    const cell = laneMask(lane, 1);
    const movers = passRiders && motion === "ride" ? this.stepperHeld : this.otherMoverHeld;
    return moverMayTake(
      motion,
      ((this.dartHeld[row] ?? 0) & cell) !== 0,
      ((((passRiders ? this.moverBlockingStanding : this.heldByStanding)[row] ?? 0) |
        (movers[row] ?? 0)) &
        cell) !==
        0,
    );
  }

  // Completed-ledger relocation checks standing bodies and pickup flags separately.
  // Only swept mover reservations participate in this symmetric final-layout query.
  isFreeForRepair(
    motion: MoverPath["motion"],
    lane: number,
    row: number,
    blocksLane: boolean,
  ): boolean {
    const bit = laneMask(lane, 1);
    const darts = moverReservationsMayShare(motion, "cross", blocksLane, true)
      ? 0
      : (this.dartHeld[row] ?? 0);
    const others = moverReservationsMayShare(motion, "steps", blocksLane, true)
      ? 0
      : moverReservationsMayShare(motion, "ride", blocksLane, true)
        ? (this.stepperHeld[row] ?? 0)
        : (this.otherMoverHeld[row] ?? 0);
    return ((darts | others) & bit) === 0;
  }

  // A mover, a dart or any other, takes the cell, when it is on the zone's rows.
  takeMover(dart: boolean, lane: number, row: number, rider = false): void {
    if (row >= 0 && row < this.taken.length) {
      const cell = laneMask(lane, 1);
      this.take(row, cell);
      addLanes(row, cell, this.moverHeld);
      addLanes(row, cell, dart ? this.dartHeld : this.otherMoverHeld);
      if (!dart && !rider) {
        addLanes(row, cell, this.stepperHeld);
      }
    }
  }

  // A moving prize takes the cell as a mover does, and holds it as a prize.
  takePrize(dart: boolean, lane: number, row: number): void {
    this.takeMover(dart, lane, row);
    if (row >= 0 && row < this.taken.length) {
      addLanes(row, laneMask(lane, 1), this.prizeHeld);
    }
  }

  // A standing spawn takes the lanes of mask in row.
  standOn(row: number, mask: number, passableByMovers = false): void {
    this.take(row, mask);
    addLanes(row, mask, this.heldByStanding);
    if (!passableByMovers) {
      addLanes(row, mask, this.moverBlockingStanding);
    }
  }

  // A standing spawn leaves the lanes of mask in row, freeing those no mover holds.
  lift(row: number, mask: number): void {
    const { heldByStanding, moverHeld, taken } = this;
    heldByStanding[row] = (heldByStanding[row] ?? 0) & ~mask;
    this.moverBlockingStanding[row] = (this.moverBlockingStanding[row] ?? 0) & ~mask;
    const freed = mask & (taken[row] ?? 0) & ~(moverHeld[row] ?? 0);
    taken[row] = (taken[row] ?? 0) & ~freed;
    this.left += laneTotal(freed);
  }

  // Holds the lanes of mask in row as a spot where a mover may end a move and stand.
  holdRest(row: number, mask: number): void {
    addLanes(row, mask, this.restHeld);
  }

  // Saves every cell ownership category and the free and reserved counts.
  save(): () => void {
    const arrays = [
      this.dartHeld,
      this.heldByStanding,
      this.moverBlockingStanding,
      this.moverHeld,
      this.otherMoverHeld,
      this.stepperHeld,
      this.prizeHeld,
      this.restHeld,
      this.taken,
    ];
    const copies = arrays.map((array) => array.slice());
    const { left, reserved } = this;
    return () => {
      arrays.forEach((array, i) => {
        array.set(itemAt(copies, i));
      });
      this.left = left;
      this.reserved = reserved;
    };
  }

  private take(row: number, mask: number): void {
    this.left -= laneTotal(mask & ~(this.taken[row] ?? 0));
    addLanes(row, mask, this.taken);
  }
}
