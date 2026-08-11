import type {
  RuntimeCapabilityIndexSnapshot,
  RuntimeDisclosedCapabilitySnapshot,
  RuntimeDisclosureAdmissionSnapshot,
  RuntimeDisclosureBudgetSnapshot,
  RuntimeDisclosureRecommendationSnapshot,
  RuntimeDisclosureUsageSnapshot,
} from '../../../domain/runtime-context-discovery/index.js';

export type {
  RuntimeCapabilityDescriptorSnapshot,
  RuntimeCapabilityIndexSnapshot,
  RuntimeCapabilityKind,
  RuntimeDisclosedCapabilitySnapshot,
  RuntimeDisclosureAdmissionSnapshot,
  RuntimeDisclosureBudgetSnapshot,
  RuntimeDisclosureCandidate,
  RuntimeDisclosureDecisionSnapshot,
  RuntimeDisclosureLevel,
  RuntimeDisclosureRejectionReason,
  RuntimeDisclosureRecommendationSnapshot,
  RuntimeDisclosureUsageSnapshot,
} from '../../../domain/runtime-context-discovery/index.js';

export interface PlanRuntimeContextDisclosureInput {
  readonly workspaceRoot: string;
  readonly requestRefId: string;
  readonly requestSummary: string;
  readonly sourceRevision?: string;
  readonly budget: RuntimeDisclosureBudgetSnapshot;
  readonly currentUsage?: Partial<RuntimeDisclosureUsageSnapshot>;
  readonly previouslyDisclosed?: readonly RuntimeDisclosedCapabilitySnapshot[];
}

export interface PlanRuntimeContextDisclosureResult {
  readonly index: RuntimeCapabilityIndexSnapshot;
  readonly recommendation: RuntimeDisclosureRecommendationSnapshot;
  readonly admission: RuntimeDisclosureAdmissionSnapshot;
  readonly source: 'report_only';
  readonly authorityEffect: 'none';
}

export interface PlanRuntimeContextDisclosure {
  conduct(input: PlanRuntimeContextDisclosureInput): Promise<PlanRuntimeContextDisclosureResult>;
}
