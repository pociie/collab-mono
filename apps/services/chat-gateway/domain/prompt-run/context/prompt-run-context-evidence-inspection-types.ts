import type {
  CoordinationDecisionAction,
  NegotiationSessionKind,
  NegotiationSessionStatus,
} from '../../coordination/index.js';
import type {
  PromptRunContextEvidenceSourceKind,
} from './prompt-run-context-evidence-materialization-types.js';
import type {
  RuntimeManifestLoadedContext,
} from '../runtime/prompt-run-runtime-manifest.js';

export type PromptRunContextEvidenceInspectionStatus = 'satisfied' | 'missing' | 'partial' | 'blocked';

export type PromptRunContextEvidenceCandidateKind = PromptRunContextEvidenceSourceKind;

export interface PromptRunContextEvidenceInspectionSource {
  readonly kind: PromptRunContextEvidenceCandidateKind;
  readonly label: string;
  readonly path?: string;
  readonly sourceRef?: string;
  readonly collection?: string;
  readonly confidence?: number;
  readonly policyStatus?: 'allowed' | 'needs_approval' | 'blocked';
  readonly budgetStatus?: 'within_budget' | 'compact_required' | 'over_budget';
}

export interface PromptRunContextEvidenceInspectionTrace {
  readonly id: string;
  readonly runId: string;
  readonly runKind?: 'orchestrator' | 'sub_agent';
  readonly ts: number;
  readonly type: string;
  readonly status?: 'running' | 'success' | 'failed';
  readonly summary: string;
  readonly detail?: unknown;
}

export interface PromptRunContextEvidenceInspectionManifest {
  readonly id: string;
  readonly loadedContext?: readonly RuntimeManifestLoadedContext[];
  readonly handoffPackage?: {
    readonly reloadPlan?: unknown;
  };
}

export interface PromptRunContextEvidenceInspectionOrchestratorRun {
  readonly id: string;
  readonly status?: string;
  readonly finalAnswer?: string;
}

export interface PromptRunContextEvidenceInspectionNegotiationSession {
  readonly id: string;
}

export interface PromptRunContextEvidenceInspectionCoordination {
  readonly id: string;
  readonly orchestratorRunId: string;
  readonly kind?: NegotiationSessionKind;
  readonly status?: NegotiationSessionStatus;
  readonly title: string;
  readonly recommendedAction?: CoordinationDecisionAction;
  readonly proposals: readonly unknown[];
  readonly responses: readonly {
    readonly response: unknown;
  }[];
  readonly updatedAt: number;
}

export interface PromptRunContextEvidenceInspectionInput {
  readonly now: string;
  readonly activeOrchestratorRuns: readonly PromptRunContextEvidenceInspectionOrchestratorRun[];
  readonly recentCompletedOrchestratorRuns: readonly PromptRunContextEvidenceInspectionOrchestratorRun[];
  readonly recentFailedRuns: readonly unknown[];
  readonly tracesByRunId: Record<string, readonly PromptRunContextEvidenceInspectionTrace[]>;
  readonly manifestsById: Record<string, PromptRunContextEvidenceInspectionManifest>;
  readonly activeCoordinations: readonly PromptRunContextEvidenceInspectionCoordination[];
  readonly recentResolvedCoordinations: readonly PromptRunContextEvidenceInspectionCoordination[];
  readonly activeNegotiationSessions: readonly PromptRunContextEvidenceInspectionNegotiationSession[];
  readonly recentResolvedNegotiationSessions: readonly PromptRunContextEvidenceInspectionNegotiationSession[];
  readonly quality?: unknown;
}

export interface PromptRunContextRequirementProjection {
  readonly id: string;
  readonly kind: string;
  readonly source: 'routing' | 'confidence' | 'inspection' | 'coordination' | 'user';
  readonly requiredBy: 'orchestrator' | 'sub_agent' | 'tool' | 'quality_gate';
  readonly reason: string;
  readonly status: PromptRunContextEvidenceInspectionStatus;
}

export interface PromptRunEvidenceCandidateProjection {
  readonly id: string;
  readonly requirementId: string;
  readonly kind: PromptRunContextEvidenceCandidateKind;
  readonly label: string;
  readonly path?: string;
  readonly sourceRef?: string;
  readonly confidence: number;
  readonly policyStatus: 'allowed' | 'needs_approval' | 'blocked';
  readonly budgetStatus: 'within_budget' | 'compact_required' | 'over_budget';
  readonly materializationStatus: 'candidate' | 'selected' | 'loaded' | 'rejected';
  readonly reason: string;
}

export interface PromptRunEvidenceResolutionProjection {
  readonly requirementId: string;
  readonly selectedCandidateIds: readonly string[];
  readonly loadedContextIds: readonly string[];
  readonly unresolvedReason?: string;
  readonly nextAction:
    | 'continue'
    | 'ask_user_to_attach'
    | 'ask_user_to_choose'
    | 'request_permission'
    | 'update_workspace_setting'
    | 'stop';
}

export interface PromptRunCoordinationContinuationProjection {
  readonly id: string;
  readonly kind?: NegotiationSessionKind;
  readonly status?: NegotiationSessionStatus;
  readonly recommendedAction?: CoordinationDecisionAction;
  readonly proposalCount: number;
  readonly responseCount: number;
  readonly lastResponseSummary?: string;
  readonly continuationStatus: 'not_started' | 'queued' | 'continued' | 'completed' | 'failed';
  readonly unresolvedReason?: string;
}

export interface PromptRunContextEvidenceInspectionProjectionSnapshot {
  readonly schemaVersion: 1;
  readonly generatedAt: string;
  readonly source: 'runtime_inspection';
  readonly summary: {
    readonly requirementCount: number;
    readonly missingRequirementCount: number;
    readonly partialRequirementCount: number;
    readonly satisfiedRequirementCount: number;
    readonly candidateCount: number;
    readonly loadedCandidateCount: number;
    readonly activeContextRequestCount: number;
    readonly staleNegotiationCount: number;
    readonly manifestSnapshotCount: number;
    readonly runTraceEventCount: number;
    readonly contextRequestedCount: number;
  };
  readonly routeContract?: unknown;
  readonly routingContextSummary?: unknown;
  readonly requirements: readonly PromptRunContextRequirementProjection[];
  readonly candidates: readonly PromptRunEvidenceCandidateProjection[];
  readonly resolutions: readonly PromptRunEvidenceResolutionProjection[];
  readonly coordinations: readonly PromptRunCoordinationContinuationProjection[];
  readonly activeNegotiations: readonly unknown[];
  readonly runtimeQuality?: unknown;
  readonly eventSummary: Record<string, number>;
  readonly actions: readonly {
    readonly id: string;
    readonly priority: 'now' | 'next' | 'watch';
    readonly source: 'Context' | 'Coordination' | 'Trace' | 'Validation';
    readonly title: string;
    readonly detail: string;
    readonly action: string;
  }[];
}

export interface RouteContractLike {
  id?: string;
  routeKind?: string;
  topology?: string;
  selectedAgents?: unknown;
  modelSelection?: unknown;
  toolPolicy?: unknown;
  approvalPolicy?: unknown;
  contextPlan?: {
    requiredKinds?: readonly string[];
    missingKinds?: readonly string[];
    loadedKinds?: readonly string[];
  };
  trace?: {
    reasoning?: string;
    evidenceIds?: readonly string[];
  };
}

export interface ContextInspectionLike {
  status?: string;
  missingContext?: readonly { code?: string; message?: string; refLabel?: string }[];
  budget?: {
    exceededKinds?: readonly string[];
  };
}

export interface PromptRunContextEvidenceSettings {
  readonly [requirementKind: string]: readonly PromptRunContextEvidenceInspectionSource[];
}

export interface PromptRunMaterializedEvidenceInspectionDecision {
  readonly requirementKind: string;
  readonly sourceKind: PromptRunContextEvidenceCandidateKind;
  readonly label: string;
  readonly status: 'loaded' | 'skipped';
  readonly path?: string;
  readonly sourceRef?: string;
}
