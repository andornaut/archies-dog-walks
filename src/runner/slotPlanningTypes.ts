// The slot planner's context, diagnostics and results, apart from planSlotSpawns so the modules it
// composes (the work meter, the plan frame, certification, the preparation cache) can name them.
import type { SlotAudit } from "./slotAudit.ts";
import type { SlotFailure, SlotLimits } from "./slotConfig.ts";
import type { SlotDelivery, SlotPartialAudit } from "./slotDelivery.ts";
import type { SlotAssignment } from "./slotPlan.ts";
import type { PlannedSpawns, SpawnPlan } from "./spawning.ts";

export interface SlotPlanningContext {
  readonly seed: number;
  readonly zoneIndex: number;
  readonly limits: SlotLimits;
}
export interface SlotAttemptDiagnostics {
  readonly candidateChecks: number;
  // The attempt's own work when it first held a layout meeting the delivery floor.
  readonly firstFloor?: { readonly candidateChecks: number; readonly propagationChecks: number };
  readonly ordering: "original" | "balanced";
  readonly propagationChecks: number;
  // Whether the attempt restarted with the reserve omission threshold (SLOT_OMISSION_RESERVE).
  readonly reserveRestart: boolean;
  readonly status: "compatible" | "partial" | "blocked" | "budget";
}
export interface SlotDiagnostics {
  readonly attempts?: readonly SlotAttemptDiagnostics[];
  readonly activeCommits: number;
  readonly anchors: number;
  readonly candidateChecks: number;
  readonly audits: number;
  readonly certificateTemplates: number;
  readonly commits: number;
  readonly compiledTemplates: number;
  readonly profileCompiles: number;
  readonly propagationChecks: number;
  readonly rejections: Readonly<Record<string, number>>;
}
export interface SlotCertificate<Kind extends string> {
  readonly assignments: readonly SlotAssignment<Kind>[];
  readonly audit: SlotAudit;
  readonly phase: "active";
  readonly plan: SpawnPlan<Kind>;
  readonly planned: PlannedSpawns<Kind>;
}
interface SlotCompositionComplete<Kind extends string> {
  readonly status: "complete";
  readonly plan: SpawnPlan<Kind>;
  readonly planned: PlannedSpawns<Kind>;
  readonly assignments: readonly SlotAssignment<Kind>[];
  readonly diagnostics: SlotDiagnostics;
}
export type SlotPlanningFailure<Kind extends string> = {
  readonly status: "unsupported";
  readonly stage: "configuration" | "construction" | "invariant";
  readonly certificates?: readonly SlotCertificate<Kind>[];
  readonly provisional?: {
    readonly assignments: readonly SlotAssignment<Kind>[];
    readonly path: PlannedSpawns<Kind>["path"];
  };
  readonly failures: readonly SlotFailure<Kind>[];
  readonly delivered: number;
  readonly diagnostics: SlotDiagnostics;
};
interface SlotCompositionPartial<Kind extends string> {
  readonly status: "partial";
  readonly plan: SpawnPlan<Kind>;
  readonly planned: PlannedSpawns<Kind>;
  readonly assignments: readonly SlotAssignment<Kind>[];
  readonly diagnostics: SlotDiagnostics;
  readonly delivery: SlotDelivery<Kind>;
  readonly partialAudit: SlotPartialAudit<Kind>;
}
export type SlotPlanningResult<Kind extends string> =
  | (SlotCompositionComplete<Kind> & {
      readonly activeAudit: SlotAudit;
      readonly delivery: SlotDelivery<Kind>;
    })
  | SlotCompositionPartial<Kind>
  | SlotPlanningFailure<Kind>;
