import type { SpawnRejection } from "./spawnAdmission.ts";

// The rule a feasibility check refuses a placement by: a spawn rejection, or a rule only the
// completed-ledger board checks.
export type FeasibilityRule =
  | SpawnRejection
  | "compiled-placement"
  | "duplicate-request"
  | "herring-coverage"
  | "herring-geometry"
  | "open-stretches"
  | "path"
  | "pickup"
  | "quota-span"
  | "request-identity"
  | "trace-binding";

// A feasibility check's refusal: its rule, and where and against what it failed. Each check
// returns its refusal, or undefined to admit.
export interface FeasibilityWitness {
  readonly rule: FeasibilityRule;
  readonly row?: number;
  readonly lastRow?: number;
  readonly mask?: number;
  readonly gap?: boolean;
  readonly moment?: number;
  readonly intrinsic?: boolean;
  readonly contributors?: readonly object[];
  readonly requests?: readonly string[];
}
