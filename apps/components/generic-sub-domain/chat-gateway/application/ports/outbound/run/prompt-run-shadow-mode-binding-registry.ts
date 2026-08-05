import type {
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

export interface PromptRunShadowModeBindingSeedIssuer {
  issue(seed: PromptRunShadowModeBindingSeed): PromptRunShadowModeBindingSeedReceipt;
}

export interface PromptRunShadowModeBindingSeedClaimant {
  claim<T>(
    receipt: PromptRunShadowModeBindingSeedReceipt,
    accept: (seed: PromptRunShadowModeBindingSeed) => T,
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

export interface IssuePromptRunShadowModeTransitionReceiptInput extends PromptRunShadowModeBindingTransitionInput {
  readonly reservationId: string;
  /** Direct Runtime-owned transition output; the adapter exact-validates the full result. */
  readonly decision: unknown;
  /** Validated material supplied only inside the seed authority's one-shot claim callback. */
  readonly successorSeed: PromptRunShadowModeBindingSeed;
}

/** Private minting edge injected only into the dormant Runtime-calling authorizer. */
export interface PromptRunShadowModeTransitionReceiptIssuer {
  issue(
    input: IssuePromptRunShadowModeTransitionReceiptInput,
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
