import {
  type AnimationSpec,
  animationSpecs as sheetAnimations,
  ASEPRITE_DIRECTIONS,
  type AsepriteSheet,
} from "@andornaut/game-kit/runtime/art/aseprite";
import { isRecord } from "@andornaut/game-kit/runtime/json";
import * as v from "valibot";

import { objectMessage, parseOrThrow, record } from "./jsonSchema.ts";

const frameIndex = v.pipe(
  v.number("must be a number"),
  v.integer("must be a whole number"),
  v.minValue(0, "must not be negative"),
);

const tagSchema = v.pipe(
  record({
    direction: v.picklist(
      ASEPRITE_DIRECTIONS,
      (issue) => `must be one of ${ASEPRITE_DIRECTIONS.join(", ")}, not ${issue.received}`,
    ),
    from: frameIndex,
    name: v.string("must be a string"),
    to: frameIndex,
  }),
  v.check(({ from, to }) => from <= to, "from must not be after to"),
);

// Aseprite's "array" export lists frames in an array, which v.record would accept.
const hashFrames = v.pipe(
  v.unknown(),
  v.check(isRecord, 'must be an object: export with the "hash" JSON format'),
  v.record(
    v.string(),
    v.object(
      { duration: v.pipe(v.number("must be a number"), v.gtValue(0, "must be positive")) },
      objectMessage,
    ),
  ),
);

// The parts of an Aseprite "hash" JSON export the kit's art/aseprite reads.
const sheetSchema = record({
  frames: hashFrames,
  meta: record({ frameTags: v.optional(v.array(tagSchema, "must be an array")) }),
});

// The export json of the texture textureKey, validated as the kit's art/aseprite reads it.
// Throws, naming the texture, on json that is not an Aseprite hash export.
export function asepriteSheet(textureKey: string, json: unknown): AsepriteSheet {
  const sheet = parseOrThrow(`${textureKey} sheet`, sheetSchema, json);
  return { frames: sheet.frames, meta: { frameTags: sheet.meta.frameTags ?? [] } };
}

// Each tag's animation in the export json of the texture textureKey, keyed by the kit's
// animationKey. Throws, naming the texture, on json that is not an Aseprite hash export or a tag
// that names a frame the export lacks.
export function animationSpecs(textureKey: string, json: unknown): AnimationSpec[] {
  const sheet = asepriteSheet(textureKey, json);
  try {
    return sheetAnimations(textureKey, sheet);
  } catch (error) {
    throw new Error(`${textureKey}: ${(error as Error).message}`, { cause: error });
  }
}
