import type { WorkCheckpointSnapshot } from '../work-history/index.js';

export type SessionHandoffSha256Digest = `sha256:${string}`;
export type SessionHandoffMode = 'full_ownership_transfer' | 'supervised_continuation';
export type SessionHandoffLifecycleState =
  | 'checkpointed'
  | 'sealed'
  | 'offered'
  | 'accepted'
  | 'rejected'
  | 'transferring'
  | 'resumed';

export const MANAGED_HANDOFF_CONTENT_KINDS = [
  'free_form_reason',
  'natural_language_rationale',
  'provider_exposed_chain_of_thought',
  'raw_prompt',
  'provider_exposed_internal_judgment',
  'lifecycle_narrative',
] as const;

export type ManagedHandoffContentKind = (typeof MANAGED_HANDOFF_CONTENT_KINDS)[number];
export type ManagedHandoffContentAvailability =
  | 'captured'
  | 'not_exposed'
  | 'redacted'
  | 'unavailable';
export type ManagedHandoffContentClassification =
  | 'public'
  | 'internal'
  | 'confidential'
  | 'restricted';

export interface ManagedHandoffContentEvidence {
  readonly kind: ManagedHandoffContentKind;
  readonly availability: ManagedHandoffContentAvailability;
  readonly classification: ManagedHandoffContentClassification;
  readonly contentRef?: string;
  readonly contentDigest?: SessionHandoffSha256Digest;
  readonly accessPolicyRef: string;
  readonly retentionPolicyRef: string;
}

export type SessionHandoffClaimDisposition =
  | 'release_on_acceptance'
  | 'transfer_on_acceptance'
  | 'target_reacquire';

export interface SessionHandoffOwnershipClaim {
  readonly claimRef: string;
  readonly resourceRef: string;
  readonly disposition: SessionHandoffClaimDisposition;
  readonly expectedDigest: SessionHandoffSha256Digest;
}

export type SessionHandoffPendingOutcome =
  | 'not_started'
  | 'failed_retryable'
  | 'blocked'
  | 'outcome_unknown';

export interface SessionHandoffPendingAttempt {
  readonly taskRef: string;
  readonly attemptRef: string;
  readonly outcomeState: SessionHandoffPendingOutcome;
}

export interface SessionHandoffWorkSnapshot {
  readonly settledTaskRefs: readonly string[];
  readonly settledOutputRefs: readonly string[];
  readonly validationRefs: readonly string[];
  readonly pendingAttempts: readonly SessionHandoffPendingAttempt[];
  readonly blockerRefs: readonly string[];
  readonly nextActions: readonly string[];
  readonly stopConditions: readonly string[];
}

export interface SessionHandoffObservedCheckpoint {
  readonly checkpointRef: string;
  readonly canonicalEventOffset: number;
  readonly sessionRevision: number;
  readonly projectionRevision: number;
  readonly stateDigest: SessionHandoffSha256Digest;
  readonly sourceRevision: string;
  readonly preconditionDigest: SessionHandoffSha256Digest;
}

export interface SessionHandoffCapsuleSnapshot {
  readonly schemaVersion: 1;
  readonly handoffId: string;
  readonly handoffMode: SessionHandoffMode;
  readonly state: 'sealed';
  readonly purpose: string;
  readonly source: {
    readonly sessionRef: string;
    readonly runRef: string;
    readonly recoveryEpoch: number;
    readonly coordinatorRef: string;
    readonly workspaceRef: string;
    readonly sourceRevision: string;
  };
  readonly targetIntent: {
    readonly requiresDistinctSession: true;
    readonly providerIndependent: true;
    readonly workspaceRef: string;
    readonly targetConstraintRefs: readonly string[];
  };
  readonly checkpoint: {
    readonly checkpointRef: string;
    readonly canonicalEventOffset: number;
    readonly sessionRevision: number;
    readonly projectionRevision: number;
    readonly stateDigest: SessionHandoffSha256Digest;
    readonly continuationRef: string;
  };
  readonly work: SessionHandoffWorkSnapshot;
  readonly ownershipClaims: readonly SessionHandoffOwnershipClaim[];
  readonly contentEvidenceRefs: readonly ManagedHandoffContentEvidence[];
  readonly externalControlPlaneRefs: readonly {
    readonly system: string;
    readonly kind: string;
    readonly ref: string;
    readonly authoritative: false;
  }[];
  readonly humanGateRefs: readonly string[];
  readonly executionRefs: readonly string[];
  readonly budgetRefs: readonly string[];
  readonly freshness: {
    readonly sealedAt: string;
    readonly expiresAt: string;
    readonly preconditionDigest: SessionHandoffSha256Digest;
  };
}

export interface CheckpointSessionHandoffInput {
  readonly handoffId: string;
  readonly handoffMode: SessionHandoffMode;
  readonly purpose: string;
  readonly checkpoint: WorkCheckpointSnapshot;
  readonly source: {
    readonly coordinatorRef: string;
    readonly workspaceRef: string;
  };
  readonly targetIntent: {
    readonly workspaceRef: string;
    readonly targetConstraintRefs?: readonly string[];
  };
  readonly work: SessionHandoffWorkSnapshot;
  readonly ownershipClaims: readonly SessionHandoffOwnershipClaim[];
  readonly contentEvidenceRefs: readonly ManagedHandoffContentEvidence[];
  readonly externalControlPlaneRefs: SessionHandoffCapsuleSnapshot['externalControlPlaneRefs'];
  readonly humanGateRefs: readonly string[];
  readonly executionRefs?: readonly string[];
  readonly budgetRefs?: readonly string[];
  readonly freshness: SessionHandoffCapsuleSnapshot['freshness'];
}

export interface OfferSessionHandoffInput {
  readonly deliveryRef: string;
  readonly capsuleDigest: SessionHandoffSha256Digest;
}

export interface SessionHandoffTargetBinding {
  readonly sessionRef: string;
  readonly runRef: string;
  readonly recoveryEpoch: number;
  readonly coordinatorRef: string;
  readonly workspaceRef: string;
}

export interface AcceptSessionHandoffInput {
  readonly capsuleDigest: SessionHandoffSha256Digest;
  readonly target: SessionHandoffTargetBinding;
  readonly observed: SessionHandoffObservedCheckpoint;
  readonly acceptedClaimRefs: readonly string[];
  readonly resolvedHumanGateRefs: readonly string[];
  readonly recordedAt: string;
}

export type SessionHandoffRejectionCode =
  | 'digest_mismatch'
  | 'expired'
  | 'superseded'
  | 'freshness_mismatch'
  | 'workspace_mismatch'
  | 'lifecycle_divergence'
  | 'ownership_conflict'
  | 'unknown_external_outcome'
  | 'human_gate_unresolved'
  | 'target_constraint_unsatisfied'
  | 'retry_lineage_invalid';

export interface RejectSessionHandoffInput {
  readonly capsuleDigest: SessionHandoffSha256Digest;
  readonly targetSessionRef: string;
  readonly rejectionCodes: readonly SessionHandoffRejectionCode[];
  readonly recordedAt: string;
}

export interface SessionHandoffAcceptanceSnapshot extends AcceptSessionHandoffInput {}
export interface SessionHandoffRejectionSnapshot extends RejectSessionHandoffInput {}

export interface SessionHandoffClaimSettlement {
  readonly claimRef: string;
  readonly disposition: SessionHandoffClaimDisposition;
  readonly receiptRef: string;
}

export interface TransferSessionHandoffInput {
  readonly capsuleDigest: SessionHandoffSha256Digest;
  readonly settlements: readonly SessionHandoffClaimSettlement[];
  readonly recordedAt: string;
}

export interface SessionHandoffTransferSnapshot extends TransferSessionHandoffInput {}

export interface SessionHandoffResumeSnapshot {
  readonly capsuleDigest: SessionHandoffSha256Digest;
  readonly targetSessionRef: string;
  readonly readinessReportRef: string;
  readonly resumeReceiptRef: string;
  readonly recordedAt: string;
}

export type SessionHandoffResumeReadinessDecision =
  | 'ready_to_resume'
  | 'blocked_acceptance'
  | 'blocked_freshness'
  | 'blocked_ownership'
  | 'blocked_lifecycle'
  | 'blocked_retry_lineage'
  | 'blocked_human_gate';

export interface SessionHandoffResumeReadinessEvidence {
  decision(): SessionHandoffResumeReadinessDecision;
  toSnapshot(): {
    readonly reportId: string;
    readonly capsuleDigest: SessionHandoffSha256Digest;
    readonly targetSessionRef: string;
  };
}

export interface SessionHandoffAggregateSnapshot {
  readonly version: number;
  readonly lifecycleState: SessionHandoffLifecycleState;
  readonly capsule: SessionHandoffCapsuleSnapshot;
  readonly capsuleDigest?: SessionHandoffSha256Digest;
  readonly offer?: OfferSessionHandoffInput;
  readonly acceptance?: SessionHandoffAcceptanceSnapshot;
  readonly rejection?: SessionHandoffRejectionSnapshot;
  readonly transfer?: SessionHandoffTransferSnapshot;
  readonly resume?: SessionHandoffResumeSnapshot;
}

export class SessionHandoffInvariantError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SessionHandoffInvariantError';
  }
}

const SHA256 = /^sha256:[0-9a-f]{64}$/;
const HANDOFF_MODES = new Set<SessionHandoffMode>([
  'full_ownership_transfer',
  'supervised_continuation',
]);
const CONTENT_AVAILABILITIES = new Set<ManagedHandoffContentAvailability>([
  'captured',
  'not_exposed',
  'redacted',
  'unavailable',
]);
const CONTENT_CLASSIFICATIONS = new Set<ManagedHandoffContentClassification>([
  'public',
  'internal',
  'confidential',
  'restricted',
]);
const CLAIM_DISPOSITIONS = new Set<SessionHandoffClaimDisposition>([
  'release_on_acceptance',
  'transfer_on_acceptance',
  'target_reacquire',
]);
const PENDING_OUTCOMES = new Set<SessionHandoffPendingOutcome>([
  'not_started',
  'failed_retryable',
  'blocked',
  'outcome_unknown',
]);

export function requiredText(value: string, field: string): string {
  const normalized = value.trim();
  if (!normalized) throw new SessionHandoffInvariantError(`${field} must not be empty`);
  return normalized;
}

export function sha256Digest(value: string, field: string): SessionHandoffSha256Digest {
  if (!SHA256.test(value)) {
    throw new SessionHandoffInvariantError(`${field} must be a sha256-prefixed lowercase digest`);
  }
  return value as SessionHandoffSha256Digest;
}

export function checkpointDigest(value: string): SessionHandoffSha256Digest {
  return sha256Digest(`sha256:${value}`, 'checkpoint.stateDigest');
}

export function counter(value: number, field: string): number {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new SessionHandoffInvariantError(`${field} must be a non-negative integer`);
  }
  return value;
}

export function timestamp(value: string, field: string): string {
  if (!Number.isFinite(Date.parse(value))) {
    throw new SessionHandoffInvariantError(`${field} must be an ISO-compatible timestamp`);
  }
  return value;
}

export function uniqueRefs(values: readonly string[], field: string): readonly string[] {
  const normalized = values.map(value => requiredText(value, field));
  if (new Set(normalized).size !== normalized.length) {
    throw new SessionHandoffInvariantError(`${field} must contain unique refs`);
  }
  return normalized;
}

export function sameRefSet(left: readonly string[], right: readonly string[]): boolean {
  return left.length === right.length && left.every(value => right.includes(value));
}

function cloneContentEvidence(
  evidence: ManagedHandoffContentEvidence,
): ManagedHandoffContentEvidence {
  return { ...evidence };
}

function cloneWork(work: SessionHandoffWorkSnapshot): SessionHandoffWorkSnapshot {
  return {
    settledTaskRefs: [...work.settledTaskRefs],
    settledOutputRefs: [...work.settledOutputRefs],
    validationRefs: [...work.validationRefs],
    pendingAttempts: work.pendingAttempts.map(attempt => ({ ...attempt })),
    blockerRefs: [...work.blockerRefs],
    nextActions: [...work.nextActions],
    stopConditions: [...work.stopConditions],
  };
}

export function cloneCapsule(
  capsule: SessionHandoffCapsuleSnapshot,
): SessionHandoffCapsuleSnapshot {
  return {
    ...capsule,
    source: { ...capsule.source },
    targetIntent: {
      ...capsule.targetIntent,
      targetConstraintRefs: [...capsule.targetIntent.targetConstraintRefs],
    },
    checkpoint: { ...capsule.checkpoint },
    work: cloneWork(capsule.work),
    ownershipClaims: capsule.ownershipClaims.map(claim => ({ ...claim })),
    contentEvidenceRefs: capsule.contentEvidenceRefs.map(cloneContentEvidence),
    externalControlPlaneRefs: capsule.externalControlPlaneRefs.map(ref => ({ ...ref })),
    humanGateRefs: [...capsule.humanGateRefs],
    executionRefs: [...capsule.executionRefs],
    budgetRefs: [...capsule.budgetRefs],
    freshness: { ...capsule.freshness },
  };
}

function validateContentEvidence(
  values: readonly ManagedHandoffContentEvidence[],
): readonly ManagedHandoffContentEvidence[] {
  const byKind = new Map<ManagedHandoffContentKind, ManagedHandoffContentEvidence>();
  for (const value of values) {
    if (!MANAGED_HANDOFF_CONTENT_KINDS.includes(value.kind)) {
      throw new SessionHandoffInvariantError(`unsupported managed content kind: ${value.kind}`);
    }
    if (byKind.has(value.kind)) {
      throw new SessionHandoffInvariantError(
        `managed content kind appears more than once: ${value.kind}`,
      );
    }
    if (!CONTENT_AVAILABILITIES.has(value.availability)) {
      throw new SessionHandoffInvariantError(`unsupported availability for ${value.kind}`);
    }
    if (!CONTENT_CLASSIFICATIONS.has(value.classification)) {
      throw new SessionHandoffInvariantError(`unsupported classification for ${value.kind}`);
    }
    requiredText(value.accessPolicyRef, `${value.kind}.accessPolicyRef`);
    requiredText(value.retentionPolicyRef, `${value.kind}.retentionPolicyRef`);
    const hasRef = value.contentRef !== undefined;
    const hasDigest = value.contentDigest !== undefined;
    if (value.availability === 'captured') {
      if (!hasRef || !hasDigest) {
        throw new SessionHandoffInvariantError(
          `captured managed content ${value.kind} requires an immutable content ref and digest`,
        );
      }
      requiredText(value.contentRef!, `${value.kind}.contentRef`);
      sha256Digest(value.contentDigest!, `${value.kind}.contentDigest`);
    } else if (hasRef || hasDigest) {
      throw new SessionHandoffInvariantError(
        `unavailable managed content ${value.kind} must not fabricate a content ref or digest`,
      );
    }
    byKind.set(value.kind, cloneContentEvidence(value));
  }
  if (byKind.size !== MANAGED_HANDOFF_CONTENT_KINDS.length) {
    throw new SessionHandoffInvariantError('every managed handoff content kind must be classified');
  }
  return MANAGED_HANDOFF_CONTENT_KINDS.map(kind => byKind.get(kind)!);
}

export function createCapsule(input: CheckpointSessionHandoffInput): SessionHandoffCapsuleSnapshot {
  if (!HANDOFF_MODES.has(input.handoffMode)) {
    throw new SessionHandoffInvariantError('handoffMode is not supported');
  }
  const sourceRevision = input.checkpoint.sourceRevisionRef
    ? requiredText(input.checkpoint.sourceRevisionRef, 'checkpoint.sourceRevisionRef')
    : undefined;
  if (!sourceRevision) {
    throw new SessionHandoffInvariantError('handoff checkpoint requires sourceRevisionRef');
  }
  if (input.targetIntent.workspaceRef !== input.source.workspaceRef) {
    throw new SessionHandoffInvariantError('target workspace must match the source workspace');
  }
  const settledTaskRefs = uniqueRefs(input.work.settledTaskRefs, 'work.settledTaskRefs');
  const pendingTaskRefs = input.work.pendingAttempts.map(attempt =>
    requiredText(attempt.taskRef, 'work.pendingAttempts.taskRef'),
  );
  if (
    new Set(pendingTaskRefs).size !== pendingTaskRefs.length ||
    pendingTaskRefs.some(taskRef => settledTaskRefs.includes(taskRef))
  ) {
    throw new SessionHandoffInvariantError(
      'pending work must contain unique, unfinished task refs',
    );
  }
  const claims = input.ownershipClaims.map(claim => ({
    claimRef: requiredText(claim.claimRef, 'ownershipClaims.claimRef'),
    resourceRef: requiredText(claim.resourceRef, 'ownershipClaims.resourceRef'),
    disposition: claim.disposition,
    expectedDigest: sha256Digest(claim.expectedDigest, 'ownershipClaims.expectedDigest'),
  }));
  if (claims.some(claim => !CLAIM_DISPOSITIONS.has(claim.disposition))) {
    throw new SessionHandoffInvariantError('ownership claim disposition is not supported');
  }
  if (new Set(claims.map(claim => claim.claimRef)).size !== claims.length) {
    throw new SessionHandoffInvariantError('ownership claims must have unique refs');
  }
  const sealedAt = timestamp(input.freshness.sealedAt, 'freshness.sealedAt');
  const expiresAt = timestamp(input.freshness.expiresAt, 'freshness.expiresAt');
  if (Date.parse(expiresAt) <= Date.parse(sealedAt)) {
    throw new SessionHandoffInvariantError('handoff expiry must be later than seal time');
  }
  const capsule: SessionHandoffCapsuleSnapshot = {
    schemaVersion: 1,
    handoffId: requiredText(input.handoffId, 'handoffId'),
    handoffMode: input.handoffMode,
    state: 'sealed',
    purpose: requiredText(input.purpose, 'purpose'),
    source: {
      sessionRef: requiredText(input.checkpoint.sessionRef, 'checkpoint.sessionRef'),
      runRef: requiredText(input.checkpoint.runRef, 'checkpoint.runRef'),
      recoveryEpoch: counter(input.checkpoint.recoveryEpoch, 'checkpoint.recoveryEpoch'),
      coordinatorRef: requiredText(input.source.coordinatorRef, 'source.coordinatorRef'),
      workspaceRef: requiredText(input.source.workspaceRef, 'source.workspaceRef'),
      sourceRevision,
    },
    targetIntent: {
      requiresDistinctSession: true,
      providerIndependent: true,
      workspaceRef: requiredText(input.targetIntent.workspaceRef, 'targetIntent.workspaceRef'),
      targetConstraintRefs: uniqueRefs(
        input.targetIntent.targetConstraintRefs ?? [],
        'targetIntent.targetConstraintRefs',
      ),
    },
    checkpoint: {
      checkpointRef: requiredText(input.checkpoint.checkpointId, 'checkpoint.checkpointId'),
      canonicalEventOffset: counter(
        input.checkpoint.canonicalEventOffset,
        'checkpoint.canonicalEventOffset',
      ),
      sessionRevision: counter(input.checkpoint.sessionRevision, 'checkpoint.sessionRevision'),
      projectionRevision: counter(
        input.checkpoint.projectionRevision,
        'checkpoint.projectionRevision',
      ),
      stateDigest: checkpointDigest(input.checkpoint.stateDigest),
      continuationRef: requiredText(input.checkpoint.continuationRef, 'checkpoint.continuationRef'),
    },
    work: {
      settledTaskRefs,
      settledOutputRefs: uniqueRefs(input.work.settledOutputRefs, 'work.settledOutputRefs'),
      validationRefs: uniqueRefs(input.work.validationRefs, 'work.validationRefs'),
      pendingAttempts: input.work.pendingAttempts.map(attempt => ({
        taskRef: requiredText(attempt.taskRef, 'work.pendingAttempts.taskRef'),
        attemptRef: requiredText(attempt.attemptRef, 'work.pendingAttempts.attemptRef'),
        outcomeState: attempt.outcomeState,
      })),
      blockerRefs: uniqueRefs(input.work.blockerRefs, 'work.blockerRefs'),
      nextActions: input.work.nextActions.map(value => requiredText(value, 'work.nextActions')),
      stopConditions: input.work.stopConditions.map(value =>
        requiredText(value, 'work.stopConditions'),
      ),
    },
    ownershipClaims: claims,
    contentEvidenceRefs: validateContentEvidence(input.contentEvidenceRefs),
    externalControlPlaneRefs: input.externalControlPlaneRefs.map(ref => {
      if (ref.authoritative !== false) {
        throw new SessionHandoffInvariantError('external control-plane refs are non-authoritative');
      }
      return {
        system: requiredText(ref.system, 'externalControlPlaneRefs.system'),
        kind: requiredText(ref.kind, 'externalControlPlaneRefs.kind'),
        ref: requiredText(ref.ref, 'externalControlPlaneRefs.ref'),
        authoritative: false,
      };
    }),
    humanGateRefs: uniqueRefs(input.humanGateRefs, 'humanGateRefs'),
    executionRefs: uniqueRefs(input.executionRefs ?? [], 'executionRefs'),
    budgetRefs: uniqueRefs(input.budgetRefs ?? [], 'budgetRefs'),
    freshness: {
      sealedAt,
      expiresAt,
      preconditionDigest: sha256Digest(
        input.freshness.preconditionDigest,
        'freshness.preconditionDigest',
      ),
    },
  };
  if (capsule.work.pendingAttempts.some(attempt => !PENDING_OUTCOMES.has(attempt.outcomeState))) {
    throw new SessionHandoffInvariantError('pending attempt outcome is not supported');
  }
  if (capsule.work.nextActions.length === 0 || capsule.work.stopConditions.length === 0) {
    throw new SessionHandoffInvariantError(
      'handoff work requires next actions and stop conditions',
    );
  }
  return cloneCapsule(capsule);
}

export function cloneAggregateSnapshot(
  snapshot: SessionHandoffAggregateSnapshot,
): SessionHandoffAggregateSnapshot {
  return {
    ...snapshot,
    capsule: cloneCapsule(snapshot.capsule),
    offer: snapshot.offer ? { ...snapshot.offer } : undefined,
    acceptance: snapshot.acceptance
      ? {
          ...snapshot.acceptance,
          target: { ...snapshot.acceptance.target },
          observed: { ...snapshot.acceptance.observed },
          acceptedClaimRefs: [...snapshot.acceptance.acceptedClaimRefs],
          resolvedHumanGateRefs: [...snapshot.acceptance.resolvedHumanGateRefs],
        }
      : undefined,
    rejection: snapshot.rejection
      ? { ...snapshot.rejection, rejectionCodes: [...snapshot.rejection.rejectionCodes] }
      : undefined,
    transfer: snapshot.transfer
      ? {
          ...snapshot.transfer,
          settlements: snapshot.transfer.settlements.map(value => ({ ...value })),
        }
      : undefined,
    resume: snapshot.resume ? { ...snapshot.resume } : undefined,
  };
}
