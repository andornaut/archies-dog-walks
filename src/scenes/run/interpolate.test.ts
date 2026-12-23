import { STEP_SECONDS } from "@andornaut/game-kit/runtime/clock/fixedStep";
import { pixels } from "@andornaut/game-kit/runtime/units";
import { describe, expect, it } from "vitest";

import { gameData } from "../../data/index.ts";
import { LANE_COUNT } from "../../data/screen.ts";
import { newRun } from "../../rules/newRun.ts";
import { screenRoadGeometry } from "../../runner/screenGeometry.ts";
import type { LaneMotion } from "../../runner/walk/laneMotion.ts";
import {
  runStreams,
  type Session,
  type SessionInput,
  startSession,
  stepSession,
} from "../../runner/walk/session.ts";
import { startRoad, type Walk } from "../../runner/walk/step.ts";
import type { WalkItem } from "../../runner/walkItems.ts";
import { laneMoveSeconds } from "../../runner/walkMotion.ts";
import { blendWalk, leadWalk, stepAlpha } from "./interpolate.ts";

const STEP_MS = STEP_SECONDS * 1000;
const RUN = newRun(gameData, 3, { dogs: ["kilo"], gear: null, walker: "casey" });
const ROAD = startRoad(5);
const MOVE = laneMoveSeconds(gameData, RUN);
// Seconds banked toward the next step, and how far a move under way has gone: both fractions
// of the pack's lane move, so the move is still under way after the banked time.
const BANKED = MOVE / 10;
const UNDER_WAY = MOVE / 2;

function item(id: number, y: number): WalkItem {
  return { height: 10, id, kind: "newspaperBox", lane: 1, laneSpan: 1, y } as WalkItem;
}

function walk(zoneDistance: number, items: WalkItem[], motion: LaneMotion, zoneIndex = 0): Walk {
  return {
    road: { ...ROAD, control: { ...ROAD.control, motion, target: target(motion) }, items },
    run: { ...RUN, zoneDistance: pixels(zoneDistance), zoneIndex },
  };
}

const target = (motion: LaneMotion): number => (motion.kind === "still" ? motion.lane : motion.to);
const still: LaneMotion = { kind: "still", lane: 2 };
const moving = (elapsed: number, from = 2, to = 3, duration = 1): LaneMotion => ({
  duration,
  elapsed,
  from,
  kind: "moving",
  to,
});
const right: SessionInput = { direction: 1, kind: "lane" };
const left: SessionInput = { direction: -1, kind: "lane" };

describe("stepAlpha", () => {
  it("is the share of a step banked", () => {
    for (const { alpha, banked } of [
      { alpha: 0, banked: 0 },
      { alpha: 0.25, banked: STEP_MS / 4 },
      { alpha: 0.5, banked: STEP_MS / 2 },
      { alpha: 1, banked: STEP_MS },
      { alpha: 0, banked: -1 },
      { alpha: 1, banked: 2 * STEP_MS },
    ]) {
      expect(stepAlpha(banked, STEP_MS)).toBeCloseTo(alpha);
    }
  });
});

describe("blendWalk", () => {
  const previous = walk(100, [item(1, 20), item(2, 50)], moving(0.2));
  const current = walk(104, [item(1, 24), item(3, 0)], moving(0.3));

  it("blends scroll and items between steps", () => {
    for (const alpha of [0, 0.25, 0.5, 0.75]) {
      const blended = blendWalk(alpha, previous, current);
      expect(blended.run.zoneDistance).toBeCloseTo(100 + 4 * alpha);
      expect(blended.road.items.map(({ id, y }) => ({ id, y }))).toEqual([
        { id: 1, y: 20 + 4 * alpha },
        { id: 3, y: 0 },
      ]);
    }
  });

  it("draws the newer step's lane control across a lane change", () => {
    for (const { from, to } of [
      { from: moving(0.2), name: "a move under way", to: moving(0.3) },
      { from: still, name: "a move that starts", to: moving(0) },
      { from: moving(0.9), name: "a move that ends", to: still },
    ]) {
      const next = walk(104, [], to);
      expect(blendWalk(0.5, walk(100, [], from), next).road.control).toBe(next.road.control);
    }
  });

  it("draws the newer step as it is across a jump", () => {
    for (const { alpha, next } of [
      { alpha: 0.5, name: "across a zone change", next: walk(4, [item(1, 24)], moving(0.3), 1) },
      { alpha: 1, name: "at the newer step", next: current },
    ]) {
      expect(blendWalk(alpha, previous, next)).toBe(next);
    }
  });
});

// Its queued-steps case plans a zone, which takes over a second in an idle 4-CPU container.
describe("leadWalk", { timeout: 30_000 }, () => {
  // The pack's lane motion drawn for a walk, the inputs queued for its next step and the
  // seconds banked toward that step.
  it("leads the drawn pack toward where it is heading", () => {
    for (const { expected, motion, queued, seconds } of [
      {
        expected: still,
        motion: still,
        name: "a still pack with nothing queued",
        queued: [],
        seconds: BANKED,
      },
      {
        expected: moving(0, 2, 3, MOVE),
        motion: still,
        name: "a queued move, before any time is banked",
        queued: [right],
        seconds: 0,
      },
      {
        expected: moving(BANKED, 2, 3, MOVE),
        motion: still,
        name: "a queued move, advanced by the banked time",
        queued: [right],
        seconds: BANKED,
      },
      {
        expected: moving(BANKED, 2, 1, MOVE),
        motion: still,
        name: "queued moves turning each other around, heading the last one's way",
        queued: [left, right, left],
        seconds: BANKED,
      },
      {
        expected: moving(UNDER_WAY + BANKED, 2, 3, MOVE),
        motion: moving(UNDER_WAY, 2, 3, MOVE),
        name: "a move under way, advanced by the banked time",
        queued: [],
        seconds: BANKED,
      },
      {
        expected: moving(MOVE - UNDER_WAY + BANKED, 3, 2, MOVE),
        motion: moving(UNDER_WAY, 2, 3, MOVE),
        name: "a move turned around by a queued move back",
        queued: [left],
        seconds: BANKED,
      },
    ] satisfies readonly {
      expected: LaneMotion;
      motion: LaneMotion;
      name: string;
      queued: SessionInput[];
      seconds: number;
    }[]) {
      const drawn = leadWalk(gameData, 5, seconds, queued, walk(0, [], motion)).road.control.motion;
      const near = (lane: LaneMotion) =>
        lane.kind === "moving" ? { ...lane, elapsed: expect.closeTo(lane.elapsed, 6) } : lane;
      expect(drawn).toEqual(near(expected));
    }
  });

  it("holds the pack and drops the queue through a hit stop, as the step does", () => {
    const stopped = walk(0, [], still);
    const held = {
      ...stopped,
      road: {
        ...stopped.road,
        hitStop: { cards: [], firing: false, seconds: 1, zoneEnded: false },
      },
    };
    expect(leadWalk(gameData, 5, BANKED, [right], held)).toBe(held);
  });

  // One started walk stepped with a move right on its first step, so a lane move may be under
  // way, kept at each count of steps the cases read. It is started once, since starting a walk
  // plans its first zone.
  const STEPS = [0, 5, 11] as const;
  let stepped: Map<number, Session> | undefined;
  function steppedSession(steps: (typeof STEPS)[number]): Session {
    stepped ??= steppedSessions();
    return stepped.get(steps)!;
  }

  function steppedSessions(): Map<number, Session> {
    const streams = runStreams(3);
    let session = startSession(gameData, streams, screenRoadGeometry, {
      road: startRoad(LANE_COUNT),
      run: RUN,
    });
    const sessions = new Map<number, Session>([[0, session]]);
    for (let step = 0; step < Math.max(...STEPS); step++) {
      const inputs = step === 0 ? [right] : [];
      session = stepSession(
        gameData,
        streams,
        screenRoadGeometry,
        STEP_SECONDS,
        inputs,
        session,
      ).session;
      sessions.set(step + 1, session);
    }
    return sessions;
  }

  // A full step's lead is the control the step itself reaches, for the same queued inputs.
  it("leads to the control the step reaches after any queued steps", () => {
    for (const { queued, steps } of [
      { queued: [], steps: 0 },
      { queued: [right], steps: 0 },
      { queued: [right, right], steps: 0 },
      { queued: [left, right], steps: 0 },
      { queued: [], steps: 5 },
      { queued: [left], steps: 5 },
      { queued: [right], steps: 5 },
      { queued: [], steps: 11 },
    ] satisfies readonly { queued: SessionInput[]; steps: (typeof STEPS)[number] }[]) {
      const session = steppedSession(steps);
      const stepped = stepSession(
        gameData,
        runStreams(3),
        screenRoadGeometry,
        STEP_SECONDS,
        queued,
        session,
      );
      const lead = leadWalk(gameData, LANE_COUNT, STEP_SECONDS, queued, session.walk);
      expect(lead.road.control).toEqual(stepped.session.walk.road.control);
    }
  });
});
