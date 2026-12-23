import type { MovementKind } from "../data/index.ts";

// A failed candidate check, not proof that no arrangement can admit the quota.
export type SpawnRejection =
  | "body"
  | "cells"
  | "geometry"
  | "kind-cap"
  | "kind-entry"
  | "kind-lane"
  | "kind-row"
  | "open-lanes"
  | "outside-road"
  | "outside-rows"
  | "outside-zone"
  | "pack-gap"
  | "path-stop"
  | "reservation"
  | "rider-gap"
  | "screen-cap"
  | "wide-gap";

export interface AdmissionReport<Kind extends string> {
  readonly placement?: {
    readonly placed: number;
    readonly ratio: number;
    readonly requested: number;
  };
  // Counts are logical groups: a delayed trail is one mover, regardless of its components.
  readonly counts: readonly {
    readonly admitted: number;
    readonly herrings: number;
    readonly kind: Kind;
    readonly movement: MovementKind | null;
    readonly requested: number;
  }[];
}
