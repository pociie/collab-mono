import {
  cloneAggregateSnapshot,
  cloneCapsule,
  counter,
  createCapsule,
  requiredText,
  sameRefSet,
  sha256Digest,
  timestamp,
  uniqueRefs,
  type AcceptSessionHandoffInput,
  type CheckpointSessionHandoffInput,
  type OfferSessionHandoffInput,
  type RejectSessionHandoffInput,
  type SessionHandoffAggregateSnapshot,
  type SessionHandoffCapsuleSnapshot,
  type SessionHandoffResumeSnapshot,
  type TransferSessionHandoffInput,
  SessionHandoffInvariantError,
} from './session-handoff-contract.js';
import type { SessionHandoffResumeReadinessReport } from './session-handoff-resume-readiness.js';

const REJECTION_CODES = new Set([
  'digest_mismatch',
  'expired',
  'superseded',
  'freshness_mismatch',
  'workspace_mismatch',
  'lifecycle_divergence',
  'ownership_conflict',
  'unknown_external_outcome',
  'human_gate_unresolved',
  'target_constraint_unsatisfied',
  'retry_lineage_invalid',
]);

function stable(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stable).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.entries(value as Record<string, unknown>)
      .filter(([, item]) => item !== undefined)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, item]) => `${JSON.stringify(key)}:${stable(item)}`)
      .join(',')}}`;
  }
  return JSON.stringify(value);
}

function same(left: unknown, right: unknown): boolean {
  return stable(left) === stable(right);
}

function sameAcceptanceReplay(
  left: AcceptSessionHandoffInput,
  right: AcceptSessionHandoffInput,
): boolean {
  return same({ ...left, recordedAt: undefined }, { ...right, recordedAt: undefined });
}

export class SessionHandoff {
  private constructor(private value: SessionHandoffAggregateSnapshot) {}

  static checkpoint(input: CheckpointSessionHandoffInput): SessionHandoff {
    return new SessionHandoff({
      version: 0,
      lifecycleState: 'checkpointed',
      capsule: createCapsule(input),
    });
  }

  static rehydrate(snapshot: SessionHandoffAggregateSnapshot): SessionHandoff {
    return new SessionHandoff(cloneAggregateSnapshot(snapshot));
  }

  capsuleForSeal(): SessionHandoffCapsuleSnapshot {
    return cloneCapsule(this.value.capsule);
  }

  sealedDigest(): string | undefined {
    return this.value.capsuleDigest;
  }

  lifecycleState(): SessionHandoffAggregateSnapshot['lifecycleState'] {
    return this.value.lifecycleState;
  }

  seal(capsuleDigest: string): void {
    const normalized = sha256Digest(capsuleDigest, 'capsuleDigest');
    if (this.value.lifecycleState === 'sealed' && this.value.capsuleDigest === normalized) return;
    if (this.value.lifecycleState !== 'checkpointed') {
      throw new SessionHandoffInvariantError('only a checkpointed handoff may be sealed');
    }
    this.value = {
      ...this.value,
      version: this.value.version + 1,
      lifecycleState: 'sealed',
      capsuleDigest: normalized,
    };
  }

  offer(input: OfferSessionHandoffInput): void {
    this.ensureExactDigest(input.capsuleDigest);
    if (this.value.lifecycleState === 'offered') return;
    if (this.value.lifecycleState !== 'sealed') {
      throw new SessionHandoffInvariantError('only a sealed handoff may be offered');
    }
    this.value = {
      ...this.value,
      version: this.value.version + 1,
      lifecycleState: 'offered',
      offer: {
        deliveryRef: requiredText(input.deliveryRef, 'deliveryRef'),
        capsuleDigest: sha256Digest(input.capsuleDigest, 'capsuleDigest'),
      },
    };
  }

  accept(input: AcceptSessionHandoffInput): void {
    this.ensureExactDigest(input.capsuleDigest);
    const normalized = this.validateAcceptance(input, this.value.acceptance === undefined);
    if (this.value.acceptance) {
      if (sameAcceptanceReplay(this.value.acceptance, normalized)) return;
      throw new SessionHandoffInvariantError(
        'handoff id and capsule digest are already bound to conflicting acceptance evidence',
      );
    }
    if (this.value.lifecycleState !== 'offered') {
      throw new SessionHandoffInvariantError('only an offered handoff may be accepted');
    }
    this.value = {
      ...this.value,
      version: this.value.version + 1,
      lifecycleState: 'accepted',
      acceptance: normalized,
    };
  }

  reject(input: RejectSessionHandoffInput): void {
    this.ensureExactDigest(input.capsuleDigest);
    const rejection = {
      capsuleDigest: sha256Digest(input.capsuleDigest, 'capsuleDigest'),
      targetSessionRef: requiredText(input.targetSessionRef, 'targetSessionRef'),
      rejectionCodes: uniqueRefs(
        input.rejectionCodes,
        'rejectionCodes',
      ) as typeof input.rejectionCodes,
      recordedAt: timestamp(input.recordedAt, 'recordedAt'),
    };
    if (rejection.rejectionCodes.length === 0) {
      throw new SessionHandoffInvariantError('rejection requires at least one closed reason code');
    }
    if (rejection.rejectionCodes.some(code => !REJECTION_CODES.has(code))) {
      throw new SessionHandoffInvariantError('rejection code is not supported');
    }
    if (this.value.lifecycleState === 'rejected' && same(this.value.rejection, rejection)) return;
    if (this.value.lifecycleState !== 'offered') {
      throw new SessionHandoffInvariantError('only an offered handoff may be rejected');
    }
    this.value = {
      ...this.value,
      version: this.value.version + 1,
      lifecycleState: 'rejected',
      rejection,
    };
  }

  transfer(input: TransferSessionHandoffInput): void {
    this.ensureExactDigest(input.capsuleDigest);
    const settlements = input.settlements.map(settlement => ({
      claimRef: requiredText(settlement.claimRef, 'settlements.claimRef'),
      disposition: settlement.disposition,
      receiptRef: requiredText(settlement.receiptRef, 'settlements.receiptRef'),
    }));
    const claims = this.value.capsule.ownershipClaims;
    if (
      settlements.length !== claims.length ||
      claims.some(claim => {
        const settlement = settlements.find(item => item.claimRef === claim.claimRef);
        return !settlement || settlement.disposition !== claim.disposition;
      }) ||
      new Set(settlements.map(settlement => settlement.claimRef)).size !== settlements.length
    ) {
      throw new SessionHandoffInvariantError(
        'transfer must atomically settle every accepted claim with its declared disposition',
      );
    }
    const transfer = {
      capsuleDigest: sha256Digest(input.capsuleDigest, 'capsuleDigest'),
      settlements,
      recordedAt: timestamp(input.recordedAt, 'recordedAt'),
    };
    if (this.value.lifecycleState === 'transferring' && same(this.value.transfer, transfer)) return;
    if (this.value.lifecycleState !== 'accepted') {
      throw new SessionHandoffInvariantError('only an accepted handoff may transfer ownership');
    }
    this.value = {
      ...this.value,
      version: this.value.version + 1,
      lifecycleState: 'transferring',
      transfer,
    };
  }

  recordResumed(
    readiness: SessionHandoffResumeReadinessReport,
    input: Omit<
      SessionHandoffResumeSnapshot,
      'capsuleDigest' | 'targetSessionRef' | 'readinessReportRef'
    >,
  ): void {
    if (readiness.decision() !== 'ready_to_resume') {
      throw new SessionHandoffInvariantError('resume requires a ready report-only decision');
    }
    const report = readiness.toSnapshot();
    this.ensureExactDigest(report.capsuleDigest);
    if (this.value.lifecycleState !== 'transferring') {
      throw new SessionHandoffInvariantError('ownership transfer must precede resume');
    }
    if (report.targetSessionRef !== this.value.acceptance?.target.sessionRef) {
      throw new SessionHandoffInvariantError(
        'resume report must bind the accepting target session',
      );
    }
    this.value = {
      ...this.value,
      version: this.value.version + 1,
      lifecycleState: 'resumed',
      resume: {
        capsuleDigest: report.capsuleDigest,
        targetSessionRef: report.targetSessionRef,
        readinessReportRef: report.reportId,
        resumeReceiptRef: requiredText(input.resumeReceiptRef, 'resumeReceiptRef'),
        recordedAt: timestamp(input.recordedAt, 'recordedAt'),
      },
    };
  }

  toSnapshot(): SessionHandoffAggregateSnapshot {
    return cloneAggregateSnapshot(this.value);
  }

  private ensureExactDigest(value: string): void {
    const candidate = sha256Digest(value, 'capsuleDigest');
    if (!this.value.capsuleDigest || this.value.capsuleDigest !== candidate) {
      throw new SessionHandoffInvariantError('operation must bind the exact sealed capsule digest');
    }
  }

  private validateAcceptance(
    input: AcceptSessionHandoffInput,
    enforceFreshnessWindow: boolean,
  ): AcceptSessionHandoffInput {
    const capsule = this.value.capsule;
    const target = {
      sessionRef: requiredText(input.target.sessionRef, 'target.sessionRef'),
      runRef: requiredText(input.target.runRef, 'target.runRef'),
      recoveryEpoch: counter(input.target.recoveryEpoch, 'target.recoveryEpoch'),
      coordinatorRef: requiredText(input.target.coordinatorRef, 'target.coordinatorRef'),
      workspaceRef: requiredText(input.target.workspaceRef, 'target.workspaceRef'),
    };
    if (target.sessionRef === capsule.source.sessionRef) {
      throw new SessionHandoffInvariantError(
        'handoff acceptance requires a distinct target session',
      );
    }
    if (target.workspaceRef !== capsule.targetIntent.workspaceRef) {
      throw new SessionHandoffInvariantError(
        'target workspace violates the sealed target constraint',
      );
    }
    if (target.recoveryEpoch <= capsule.source.recoveryEpoch) {
      throw new SessionHandoffInvariantError(
        'target recovery epoch must be newer than source epoch',
      );
    }
    const observed = {
      checkpointRef: requiredText(input.observed.checkpointRef, 'observed.checkpointRef'),
      canonicalEventOffset: counter(
        input.observed.canonicalEventOffset,
        'observed.canonicalEventOffset',
      ),
      sessionRevision: counter(input.observed.sessionRevision, 'observed.sessionRevision'),
      projectionRevision: counter(input.observed.projectionRevision, 'observed.projectionRevision'),
      stateDigest: sha256Digest(input.observed.stateDigest, 'observed.stateDigest'),
      sourceRevision: requiredText(input.observed.sourceRevision, 'observed.sourceRevision'),
      preconditionDigest: sha256Digest(
        input.observed.preconditionDigest,
        'observed.preconditionDigest',
      ),
    };
    const expected = {
      ...capsule.checkpoint,
      sourceRevision: capsule.source.sourceRevision,
      preconditionDigest: capsule.freshness.preconditionDigest,
    };
    if (
      observed.checkpointRef !== expected.checkpointRef ||
      observed.canonicalEventOffset !== expected.canonicalEventOffset ||
      observed.sessionRevision !== expected.sessionRevision ||
      observed.projectionRevision !== expected.projectionRevision ||
      observed.stateDigest !== expected.stateDigest ||
      observed.sourceRevision !== expected.sourceRevision ||
      observed.preconditionDigest !== expected.preconditionDigest
    ) {
      throw new SessionHandoffInvariantError(
        'acceptance freshness must match the sealed checkpoint exactly',
      );
    }
    const recordedAt = timestamp(input.recordedAt, 'recordedAt');
    if (
      enforceFreshnessWindow &&
      (Date.parse(recordedAt) < Date.parse(capsule.freshness.sealedAt) ||
        Date.parse(recordedAt) >= Date.parse(capsule.freshness.expiresAt))
    ) {
      throw new SessionHandoffInvariantError('expired handoff capsule cannot be accepted');
    }
    const acceptedClaimRefs = uniqueRefs(input.acceptedClaimRefs, 'acceptedClaimRefs');
    const claimRefs = capsule.ownershipClaims.map(claim => claim.claimRef);
    if (!sameRefSet(acceptedClaimRefs, claimRefs)) {
      throw new SessionHandoffInvariantError(
        'acceptance must atomically accept every claim disposition',
      );
    }
    const resolvedHumanGateRefs = uniqueRefs(input.resolvedHumanGateRefs, 'resolvedHumanGateRefs');
    if (!capsule.humanGateRefs.every(ref => resolvedHumanGateRefs.includes(ref))) {
      throw new SessionHandoffInvariantError(
        'all required human gates must be resolved before acceptance',
      );
    }
    return {
      capsuleDigest: sha256Digest(input.capsuleDigest, 'capsuleDigest'),
      target,
      observed,
      acceptedClaimRefs: [...acceptedClaimRefs].sort(),
      resolvedHumanGateRefs: [...resolvedHumanGateRefs].sort(),
      recordedAt,
    };
  }
}
