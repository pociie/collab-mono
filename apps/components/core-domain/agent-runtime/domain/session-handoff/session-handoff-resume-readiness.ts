import type { SessionHandoff } from './session-handoff.js';
import {
  cloneAggregateSnapshot,
  counter,
  requiredText,
  sha256Digest,
  timestamp,
  uniqueRefs,
  type SessionHandoffObservedCheckpoint,
  type SessionHandoffSha256Digest,
} from './session-handoff-contract.js';

export const SESSION_HANDOFF_READINESS_CHECKS = [
  'capsule_digest',
  'acceptance_binding',
  'checkpoint_freshness',
  'canonical_projection_reconciled',
  'source_claims_released_or_transfer_authorized',
  'target_claims_reacquired',
  'external_control_plane_reconciled',
  'target_run_recorded',
] as const;

export type SessionHandoffReadinessCheckCode = (typeof SESSION_HANDOFF_READINESS_CHECKS)[number];

export const SESSION_HANDOFF_PRERESUME_OPERATIONS = [
  'verify_capsule_digest',
  'revalidate_freshness',
  'reconcile_canonical_projection',
  'release_or_authorize_source_claims',
  'reacquire_target_claims',
  'reconcile_external_control_plane',
  'record_target_run_and_epoch',
] as const;

export type SessionHandoffPreresumeOperationKind =
  (typeof SESSION_HANDOFF_PRERESUME_OPERATIONS)[number];

export interface SessionHandoffReadinessCheck {
  readonly code: SessionHandoffReadinessCheckCode;
  readonly status: 'passed' | 'failed' | 'pending';
  readonly evidenceRefs: readonly string[];
}

export interface SessionHandoffPreresumeOperationReceipt {
  readonly sequence: number;
  readonly kind: SessionHandoffPreresumeOperationKind;
  readonly status: 'passed' | 'failed' | 'pending';
  readonly receiptRefs: readonly string[];
}

export interface SessionHandoffRetryAttempt {
  readonly taskRef: string;
  readonly retryOfAttemptRef: string;
  readonly targetAttemptRef: string;
}

export interface SessionHandoffResumeReadinessInput {
  readonly reportId: string;
  readonly capsuleDigest: SessionHandoffSha256Digest;
  readonly evaluatedAt: string;
  readonly targetSessionRef: string;
  readonly targetRunRef: string;
  readonly targetRecoveryEpoch: number;
  readonly observed: SessionHandoffObservedCheckpoint;
  readonly readinessChecks: readonly SessionHandoffReadinessCheck[];
  readonly operationReceipts: readonly SessionHandoffPreresumeOperationReceipt[];
  readonly retryAttempts: readonly SessionHandoffRetryAttempt[];
  readonly reconciledUnknownOutcomeAttemptRefs: readonly string[];
  readonly unresolvedHumanGateRefs: readonly string[];
}

export type SessionHandoffResumeReadinessDecision =
  | 'ready_to_resume'
  | 'blocked_acceptance'
  | 'blocked_freshness'
  | 'blocked_ownership'
  | 'blocked_lifecycle'
  | 'blocked_retry_lineage'
  | 'blocked_human_gate';

export interface SessionHandoffResumeReadinessSnapshot {
  readonly reportId: string;
  readonly handoffId: string;
  readonly capsuleDigest: SessionHandoffSha256Digest;
  readonly targetSessionRef: string;
  readonly targetRunRef: string;
  readonly targetRecoveryEpoch: number;
  readonly evaluatedAt: string;
  readonly decision: SessionHandoffResumeReadinessDecision;
  readonly source: 'report_only';
  readonly nextOperation?: 'resume_dispatch';
  readonly findings: readonly string[];
  readonly retryAttempts: readonly SessionHandoffRetryAttempt[];
  readonly readinessChecks: readonly SessionHandoffReadinessCheck[];
  readonly operationReceipts: readonly SessionHandoffPreresumeOperationReceipt[];
}

export class SessionHandoffResumeReadinessReport {
  constructor(private readonly value: SessionHandoffResumeReadinessSnapshot) {}

  decision(): SessionHandoffResumeReadinessDecision {
    return this.value.decision;
  }

  toSnapshot(): SessionHandoffResumeReadinessSnapshot {
    return {
      ...this.value,
      findings: [...this.value.findings],
      retryAttempts: this.value.retryAttempts.map(value => ({ ...value })),
      readinessChecks: this.value.readinessChecks.map(value => ({
        ...value,
        evidenceRefs: [...value.evidenceRefs],
      })),
      operationReceipts: this.value.operationReceipts.map(value => ({
        ...value,
        receiptRefs: [...value.receiptRefs],
      })),
    };
  }
}

function observationsMatch(
  observed: SessionHandoffObservedCheckpoint,
  expected: SessionHandoffObservedCheckpoint,
): boolean {
  return Object.keys(expected).every(
    key =>
      observed[key as keyof SessionHandoffObservedCheckpoint] ===
      expected[key as keyof SessionHandoffObservedCheckpoint],
  );
}

export class SessionHandoffResumeReadinessPolicy {
  static evaluate(
    handoff: SessionHandoff,
    input: SessionHandoffResumeReadinessInput,
  ): SessionHandoffResumeReadinessReport {
    const state = cloneAggregateSnapshot(handoff.toSnapshot());
    const findings: string[] = [];
    let decision: SessionHandoffResumeReadinessDecision = 'ready_to_resume';
    const block = (candidate: SessionHandoffResumeReadinessDecision, finding: string): void => {
      findings.push(finding);
      if (decision === 'ready_to_resume') decision = candidate;
    };

    const capsuleDigest = sha256Digest(input.capsuleDigest, 'capsuleDigest');
    const evaluatedAt = timestamp(input.evaluatedAt, 'evaluatedAt');
    const targetSessionRef = requiredText(input.targetSessionRef, 'targetSessionRef');
    const targetRunRef = requiredText(input.targetRunRef, 'targetRunRef');
    const targetRecoveryEpoch = counter(input.targetRecoveryEpoch, 'targetRecoveryEpoch');
    const acceptance = state.acceptance;
    if (!acceptance || !state.capsuleDigest || state.capsuleDigest !== capsuleDigest) {
      block('blocked_acceptance', 'readiness must bind the exact accepted capsule digest');
    }
    if (
      !acceptance ||
      acceptance.target.sessionRef !== targetSessionRef ||
      acceptance.target.runRef !== targetRunRef ||
      acceptance.target.recoveryEpoch !== targetRecoveryEpoch
    ) {
      block(
        'blocked_acceptance',
        'readiness target must match the accepted target session, run, and epoch',
      );
    }
    if (state.lifecycleState !== 'transferring' || !state.transfer) {
      block('blocked_ownership', 'atomic ownership transfer settlement is missing');
    }
    if (Date.parse(evaluatedAt) >= Date.parse(state.capsule.freshness.expiresAt)) {
      block('blocked_freshness', 'handoff capsule expired before target revalidation');
    }
    const expectedObserved: SessionHandoffObservedCheckpoint = {
      checkpointRef: state.capsule.checkpoint.checkpointRef,
      canonicalEventOffset: state.capsule.checkpoint.canonicalEventOffset,
      sessionRevision: state.capsule.checkpoint.sessionRevision,
      projectionRevision: state.capsule.checkpoint.projectionRevision,
      stateDigest: state.capsule.checkpoint.stateDigest,
      sourceRevision: state.capsule.source.sourceRevision,
      preconditionDigest: state.capsule.freshness.preconditionDigest,
    };
    if (!observationsMatch(input.observed, expectedObserved)) {
      block('blocked_freshness', 'target observations drifted from the accepted checkpoint');
    }
    if (input.unresolvedHumanGateRefs.length > 0) {
      block('blocked_human_gate', 'unresolved human gates block resume');
    }

    const checks = input.readinessChecks.map(check => ({
      ...check,
      evidenceRefs: uniqueRefs(check.evidenceRefs, `${check.code}.evidenceRefs`),
    }));
    if (
      checks.length !== SESSION_HANDOFF_READINESS_CHECKS.length ||
      new Set(checks.map(check => check.code)).size !== checks.length ||
      SESSION_HANDOFF_READINESS_CHECKS.some(
        code =>
          !checks.some(
            check => check.code === code && check.status === 'passed' && check.evidenceRefs.length,
          ),
      )
    ) {
      block('blocked_lifecycle', 'every readiness check requires passing canonical evidence');
    }

    const operations = input.operationReceipts.map(operation => ({
      ...operation,
      receiptRefs: uniqueRefs(operation.receiptRefs, `${operation.kind}.receiptRefs`),
    }));
    if (
      operations.length !== SESSION_HANDOFF_PRERESUME_OPERATIONS.length ||
      SESSION_HANDOFF_PRERESUME_OPERATIONS.some((kind, index) => {
        const operation = operations[index];
        return (
          !operation ||
          operation.sequence !== index + 1 ||
          operation.kind !== kind ||
          operation.status !== 'passed' ||
          operation.receiptRefs.length === 0
        );
      })
    ) {
      block('blocked_lifecycle', 'ordered pre-resume operations require durable passing receipts');
    }

    const retries = input.retryAttempts.map(retry => ({
      taskRef: requiredText(retry.taskRef, 'retryAttempts.taskRef'),
      retryOfAttemptRef: requiredText(retry.retryOfAttemptRef, 'retryAttempts.retryOfAttemptRef'),
      targetAttemptRef: requiredText(retry.targetAttemptRef, 'retryAttempts.targetAttemptRef'),
    }));
    const pending = state.capsule.work.pendingAttempts;
    const settled = state.capsule.work.settledTaskRefs;
    const reconciledUnknown = new Set(
      uniqueRefs(input.reconciledUnknownOutcomeAttemptRefs, 'reconciledUnknownOutcomeAttemptRefs'),
    );
    const retryInvalid =
      retries.length !== pending.length ||
      new Set(retries.map(retry => retry.taskRef)).size !== retries.length ||
      retries.some(retry => {
        const source = pending.find(attempt => attempt.taskRef === retry.taskRef);
        return (
          !source ||
          settled.includes(retry.taskRef) ||
          source.attemptRef !== retry.retryOfAttemptRef ||
          retry.targetAttemptRef === retry.retryOfAttemptRef ||
          (source.outcomeState === 'outcome_unknown' && !reconciledUnknown.has(source.attemptRef))
        );
      });
    if (retryInvalid) {
      block(
        'blocked_retry_lineage',
        'only unfinished work may receive one fresh successor attempt',
      );
    }

    return new SessionHandoffResumeReadinessReport({
      reportId: requiredText(input.reportId, 'reportId'),
      handoffId: state.capsule.handoffId,
      capsuleDigest,
      targetSessionRef,
      targetRunRef,
      targetRecoveryEpoch,
      evaluatedAt,
      decision,
      source: 'report_only',
      nextOperation: decision === 'ready_to_resume' ? 'resume_dispatch' : undefined,
      findings,
      retryAttempts: retries,
      readinessChecks: checks,
      operationReceipts: operations,
    });
  }
}
