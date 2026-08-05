import type {
  OrchestratorRun,
  PromptRunShadowCapabilityId,
  PromptRunShadowCapabilityRequest,
  PromptRunShadowMode,
  PromptRunShadowWorkstream,
} from '../../../../domain/prompt-run/index.js';

export interface PromptRunShadowModeBindingBudget {
  readonly contextTokenBudget: number;
  readonly costBudget: number;
  readonly workerBudget: number;
  readonly retryBudget: number;
  readonly loopBudget: number;
  readonly parallelismBudget: number;
}

export interface PromptRunShadowModeBindingCapabilityDecision {
  readonly decision: 'allow' | 'allow_degraded' | 'require_context' | 'require_approval' | 'block';
  readonly allowedCapabilityIds: readonly PromptRunShadowCapabilityId[];
  readonly degradedCapabilityIds: readonly PromptRunShadowCapabilityId[];
  readonly deniedCapabilityIds: readonly PromptRunShadowCapabilityId[];
  readonly requiredActions: readonly string[];
  readonly stopCondition?:
    | 'before_workspace_read'
    | 'before_workspace_write'
    | 'before_external_edge';
  readonly zeroGrant: true;
}

/** Private, value-free Runtime material. It is not an execution authority or public carrier. */
export interface PromptRunShadowModeBindingSeed {
  readonly schemaVersion: 1;
  readonly mode: PromptRunShadowMode;
  readonly policyVersion: string;
  readonly workstreams: readonly PromptRunShadowWorkstream[];
  readonly capabilityRequests: readonly PromptRunShadowCapabilityRequest[];
  readonly capabilityDecision: PromptRunShadowModeBindingCapabilityDecision;
  readonly workspaceStatus: 'not_requested' | 'unavailable' | 'present_untrusted';
  readonly budget: PromptRunShadowModeBindingBudget;
  readonly evidenceRefs: readonly string[];
  readonly zeroGrant: true;
  readonly hardSafety: 'preserved';
  readonly finalEdgeEnforcement: 'required';
}

export interface PromptRunShadowModeClaimedPrincipal {
  readonly connectionId: string;
  readonly claimedTeamId: string;
  readonly claimedUserId: string;
}

export type PromptRunShadowModeBindingState =
  | 'candidate'
  | 'attached'
  | 'retained'
  | 'reserved_for_continuation'
  | 'cancelled'
  | 'expired'
  | 'closed';

declare const promptRunShadowModeBindingHandleBrand: unique symbol;
declare const promptRunShadowModeAttemptCancellationBrand: unique symbol;
declare const promptRunShadowModeBindingSeedReceiptBrand: unique symbol;
declare const promptRunShadowModePreparedSuccessorReceiptBrand: unique symbol;
declare const promptRunShadowModePreparedSuccessorGenerationBrand: unique symbol;
declare const promptRunShadowModeFreshDerivationReceiptBrand: unique symbol;
declare const promptRunShadowModeReservationChallengeBrand: unique symbol;
declare const promptRunShadowModeRunCancellationChallengeBrand: unique symbol;
declare const promptRunShadowModeTransitionReceiptBrand: unique symbol;

/** Opaque process-local identity. It intentionally has no serializable identifier. */
export interface PromptRunShadowModeBindingHandle {
  readonly [promptRunShadowModeBindingHandleBrand]: true;
}

export interface PromptRunShadowModeAttemptCancellation {
  readonly [promptRunShadowModeAttemptCancellationBrand]: true;
  cancelAttempt(): void;
  releaseAttempt(): void;
}

/** Opaque, process-local proof that the P1 readiness owner issued validated seed material. */
export interface PromptRunShadowModeBindingSeedReceipt {
  readonly [promptRunShadowModeBindingSeedReceiptBrand]: true;
}

/** Opaque identity distinguishing repeated continuations that may reuse request refs. */
export interface PromptRunShadowModePreparedSuccessorGeneration {
  readonly [promptRunShadowModePreparedSuccessorGenerationBrand]: true;
}

/** One-shot proof issued only from an actual ready continuation result. */
export interface PromptRunShadowModePreparedSuccessorReceipt {
  readonly [promptRunShadowModePreparedSuccessorReceiptBrand]: true;
}

/** One-shot proof emitted only after the fresh continuation owner calls complete. */
export interface PromptRunShadowModeFreshDerivationReceipt {
  readonly [promptRunShadowModeFreshDerivationReceiptBrand]: true;
}

/** One-shot, revision-bound proof of a reserved logical binding. */
export interface PromptRunShadowModeReservationChallenge {
  readonly [promptRunShadowModeReservationChallengeBrand]: true;
}

/** One-shot proof that the exact old/sub-agent/successor run set survived cancellation checks. */
export interface PromptRunShadowModeRunCancellationChallenge {
  readonly [promptRunShadowModeRunCancellationChallengeBrand]: true;
}

export interface PromptRunShadowModeBindingSeedIssuer {
  issue(seed: PromptRunShadowModeBindingSeed): PromptRunShadowModeBindingSeedReceipt;
}

export interface PromptRunShadowModeBindingSeedClaimant {
  claim<T>(
    receipt: PromptRunShadowModeBindingSeedReceipt,
    accept: (seed: PromptRunShadowModeBindingSeed) => T,
  ): T;
}

export type PromptRunShadowModeTransitionReason =
  | 'trusted_session_request'
  | 'automatic_unprivileged'
  | 'loop_execution_required'
  | 'degraded_fallback';

export type PromptRunShadowModeZeroGrantWorkspace =
  | { readonly status: 'not_requested' }
  | { readonly status: 'unavailable' }
  | { readonly status: 'present_untrusted'; readonly root: string };

export interface PromptRunShadowModeContinuationCorrelation {
  readonly originalRequestRefId: string;
  readonly successorRequestRefId: string;
  readonly successorTaskRefId?: string;
  readonly claimedPrincipal: PromptRunShadowModeClaimedPrincipal;
  readonly coordinationId: string;
  readonly originalOrchestratorRunId: string;
  readonly subAgentRunId: string;
}

export interface PromptRunShadowModePreparedSuccessorRequest {
  readonly requestRefId: string;
  readonly taskRefId?: string;
  readonly teamId: string;
  readonly userId: string;
  readonly content: string;
  readonly candidateWorkspacePath?: string;
}

export interface PromptRunShadowModePreparedSuccessorIssueMaterial {
  readonly request: PromptRunShadowModePreparedSuccessorRequest;
  readonly correlation: PromptRunShadowModeContinuationCorrelation;
}

export interface PromptRunShadowModePreparedSuccessorMaterial extends PromptRunShadowModePreparedSuccessorIssueMaterial {
  readonly generation: PromptRunShadowModePreparedSuccessorGeneration;
}

export interface PromptRunShadowModePreparedSuccessorIssuer {
  issue(
    material: PromptRunShadowModePreparedSuccessorIssueMaterial,
  ): PromptRunShadowModePreparedSuccessorReceipt;
}

export interface PromptRunShadowModePreparedSuccessorClaimant {
  claim<T>(
    receipt: PromptRunShadowModePreparedSuccessorReceipt,
    accept: (material: PromptRunShadowModePreparedSuccessorMaterial) => T,
  ): T;
}

export interface PromptRunShadowModeFreshDerivationMaterial {
  readonly generation: PromptRunShadowModePreparedSuccessorGeneration;
  readonly successorSeed: PromptRunShadowModeBindingSeed;
  readonly workspace: PromptRunShadowModeZeroGrantWorkspace;
  readonly reason: PromptRunShadowModeTransitionReason;
  readonly correlation: PromptRunShadowModeContinuationCorrelation;
  readonly evidenceRefs: readonly string[];
}

export interface IssuePromptRunShadowModeRunCancellationChallengeInput {
  readonly generation: PromptRunShadowModePreparedSuccessorGeneration;
  readonly correlation: PromptRunShadowModeContinuationCorrelation;
  readonly persistedSuccessor: OrchestratorRun;
}

export interface PromptRunShadowModeRunCancellationChallengeIssuer {
  issue(
    input: IssuePromptRunShadowModeRunCancellationChallengeInput,
  ): PromptRunShadowModeRunCancellationChallenge;
}

export interface PromptRunShadowModeRunCancellationClaimant {
  evaluate<T>(
    challenge: PromptRunShadowModeRunCancellationChallenge,
    expected: {
      readonly generation: PromptRunShadowModePreparedSuccessorGeneration;
      readonly correlation: PromptRunShadowModeContinuationCorrelation;
    },
    accept: (facts: {
      readonly cancellationChecked: true;
      readonly successorOrchestratorRunId: string;
    }) => T,
  ): T;
}

export interface PromptRunShadowModeFreshDerivationIssuer {
  issue(
    material: PromptRunShadowModeFreshDerivationMaterial,
  ): PromptRunShadowModeFreshDerivationReceipt;
}

export interface PromptRunShadowModeFreshDerivationClaimant {
  claim<T>(
    receipt: PromptRunShadowModeFreshDerivationReceipt,
    accept: (material: PromptRunShadowModeFreshDerivationMaterial) => T,
  ): T;
}

export interface PromptRunShadowModeTransitionReceipt {
  readonly [promptRunShadowModeTransitionReceiptBrand]: true;
}

export interface PromptRunShadowModeBindingTransitionResult {
  readonly state: PromptRunShadowModeBindingState;
  readonly revision: number;
  readonly attemptCancellation?: PromptRunShadowModeAttemptCancellation;
  readonly reservation?: {
    readonly reservationId: string;
    readonly expiresAt: number;
  };
}

export interface PromptRunShadowModeBindingLease {
  readonly handle: PromptRunShadowModeBindingHandle;
  readonly revision: 0;
  discard(): void;
}

export interface CreatePromptRunShadowModeBindingCandidateInput {
  readonly requestRefId: string;
  readonly taskRefId?: string;
  readonly claimedPrincipal: PromptRunShadowModeClaimedPrincipal;
  readonly seedReceipt: PromptRunShadowModeBindingSeedReceipt;
  readonly expiresAt: number;
}

export interface PromptRunShadowModeBindingTransitionInput {
  readonly handle: PromptRunShadowModeBindingHandle;
  readonly expectedRevision: number;
}

export interface AttachPromptRunShadowModeBindingInput extends PromptRunShadowModeBindingTransitionInput {
  readonly orchestratorRunId: string;
}

export interface RetainPromptRunShadowModeBindingInput extends PromptRunShadowModeBindingTransitionInput {
  readonly reason: 'approval' | 'handoff_review';
}

export interface ReservePromptRunShadowModeBindingInput extends PromptRunShadowModeBindingTransitionInput {
  readonly requestRefId: string;
  readonly taskRefId?: string;
  readonly claimedPrincipal: PromptRunShadowModeClaimedPrincipal;
  readonly coordinationId: string;
  readonly orchestratorRunId: string;
  readonly subAgentRunId: string;
  readonly expiresAt: number;
}

export interface ConsumePromptRunShadowModeBindingInput extends PromptRunShadowModeBindingTransitionInput {
  readonly originalRequestRefId: string;
  readonly reservationId: string;
  readonly coordinationId: string;
  readonly originalOrchestratorRunId: string;
  readonly subAgentRunId: string;
  readonly successorRequestRefId: string;
  readonly successorTaskRefId?: string;
  readonly successorOrchestratorRunId: string;
  readonly successorExpiresAt: number;
  readonly claimedPrincipal: PromptRunShadowModeClaimedPrincipal;
  readonly transitionReceipt: PromptRunShadowModeTransitionReceipt;
}

export interface IssuePromptRunShadowModeReservationChallengeInput extends PromptRunShadowModeBindingTransitionInput {
  readonly reservationId: string;
  readonly originalRequestRefId: string;
  readonly coordinationId: string;
  readonly originalOrchestratorRunId: string;
  readonly subAgentRunId: string;
  readonly claimedPrincipal: PromptRunShadowModeClaimedPrincipal;
}

export interface PromptRunShadowModeReservationChallengeIssuer {
  challenge(
    input: IssuePromptRunShadowModeReservationChallengeInput,
  ): PromptRunShadowModeReservationChallenge;
}

export interface EvaluatePromptRunShadowModeReservedTransitionInput {
  readonly challenge: PromptRunShadowModeReservationChallenge;
  readonly correlation: PromptRunShadowModeContinuationCorrelation;
  readonly evaluate: (facts: {
    readonly priorMode: PromptRunShadowMode;
    readonly sessionState: 'active';
  }) => {
    readonly decision: unknown;
    readonly successorSeed: PromptRunShadowModeBindingSeed;
    readonly successorOrchestratorRunId: string;
  };
}

/** Private pre/post-checked minting edge injected only into the dormant authorizer. */
export interface PromptRunShadowModeTransitionReceiptIssuer {
  issue(
    input: EvaluatePromptRunShadowModeReservedTransitionInput,
  ): PromptRunShadowModeTransitionReceipt;
}

export interface PromptRunShadowModeBindingRegistry {
  createCandidate(
    input: CreatePromptRunShadowModeBindingCandidateInput,
  ): PromptRunShadowModeBindingLease;
  attach(input: AttachPromptRunShadowModeBindingInput): PromptRunShadowModeBindingTransitionResult;
  retain(input: RetainPromptRunShadowModeBindingInput): PromptRunShadowModeBindingTransitionResult;
  reserve(
    input: ReservePromptRunShadowModeBindingInput,
  ): PromptRunShadowModeBindingTransitionResult;
  consume(
    input: ConsumePromptRunShadowModeBindingInput,
  ): PromptRunShadowModeBindingTransitionResult;
  terminal(
    input: PromptRunShadowModeBindingTransitionInput,
  ): PromptRunShadowModeBindingTransitionResult;
  cancel(
    input: PromptRunShadowModeBindingTransitionInput,
  ): PromptRunShadowModeBindingTransitionResult;
  expire(
    input: PromptRunShadowModeBindingTransitionInput,
  ): PromptRunShadowModeBindingTransitionResult;
}
