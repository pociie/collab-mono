import { describe, expect, it } from 'vitest';
import type { WorkCheckpointSnapshot } from '../work-history/index.js';
import {
  SessionHandoff,
  SessionHandoffInvariantError,
  SessionHandoffResumeReadinessPolicy,
  type ManagedHandoffContentEvidence,
  type SessionHandoffResumeReadinessInput,
} from './index.js';

const digest = (value: string) => `sha256:${value.repeat(64)}` as const;

function checkpoint(): WorkCheckpointSnapshot {
  return {
    checkpointId: 'checkpoint:source',
    checkpointKind: 'pause',
    sessionRef: 'session:source',
    sliceRef: 'slice:handoff',
    runRef: 'run:source',
    recoveryEpoch: 3,
    canonicalEventOffset: 44,
    sessionSequence: 5,
    sessionRevision: 9,
    projectionRevision: 9,
    stateDigest: 'a'.repeat(64),
    sourceRevisionRef: 'commit:source',
    resourceSnapshots: [],
    validationRefs: ['validation:accepted'],
    decisionRefs: [],
    externalEffectRefs: [],
    continuationRef: 'continuation:source',
    createdAt: '2026-08-10T06:00:00.000Z',
    createdBy: 'coordinator:source',
  };
}

function contentEvidence(): readonly ManagedHandoffContentEvidence[] {
  return [
    {
      kind: 'free_form_reason',
      availability: 'captured',
      classification: 'internal',
      contentRef: 'content:reason',
      contentDigest: digest('b'),
      accessPolicyRef: 'access:runtime-owner',
      retentionPolicyRef: 'retention:project',
    },
    {
      kind: 'natural_language_rationale',
      availability: 'captured',
      classification: 'internal',
      contentRef: 'content:rationale',
      contentDigest: digest('c'),
      accessPolicyRef: 'access:runtime-owner',
      retentionPolicyRef: 'retention:project',
    },
    {
      kind: 'provider_exposed_chain_of_thought',
      availability: 'not_exposed',
      classification: 'restricted',
      accessPolicyRef: 'access:runtime-owner',
      retentionPolicyRef: 'retention:availability-only',
    },
    {
      kind: 'raw_prompt',
      availability: 'redacted',
      classification: 'restricted',
      accessPolicyRef: 'access:runtime-owner',
      retentionPolicyRef: 'retention:availability-only',
    },
    {
      kind: 'provider_exposed_internal_judgment',
      availability: 'unavailable',
      classification: 'confidential',
      accessPolicyRef: 'access:runtime-owner',
      retentionPolicyRef: 'retention:availability-only',
    },
    {
      kind: 'lifecycle_narrative',
      availability: 'captured',
      classification: 'internal',
      contentRef: 'content:lifecycle',
      contentDigest: digest('d'),
      accessPolicyRef: 'access:runtime-owner',
      retentionPolicyRef: 'retention:project',
    },
  ];
}

function checkpointedHandoff(): SessionHandoff {
  return SessionHandoff.checkpoint({
    handoffId: 'handoff:1',
    handoffMode: 'full_ownership_transfer',
    purpose: 'Continue unfinished runtime work in a distinct session',
    checkpoint: checkpoint(),
    source: {
      coordinatorRef: 'coordinator:source',
      workspaceRef: 'workspace:1',
    },
    targetIntent: {
      workspaceRef: 'workspace:1',
      targetConstraintRefs: ['constraint:bounded-write-set'],
    },
    work: {
      settledTaskRefs: ['task:settled'],
      settledOutputRefs: ['output:settled'],
      validationRefs: ['validation:accepted'],
      pendingAttempts: [
        {
          taskRef: 'task:unfinished',
          attemptRef: 'attempt:source',
          outcomeState: 'failed_retryable',
        },
      ],
      blockerRefs: [],
      nextActions: ['Revalidate then continue unfinished work'],
      stopConditions: ['Stop on digest or ownership drift'],
    },
    ownershipClaims: [
      {
        claimRef: 'claim:release',
        resourceRef: 'path:source.ts',
        disposition: 'release_on_acceptance',
        expectedDigest: digest('e'),
      },
      {
        claimRef: 'claim:target',
        resourceRef: 'path:target.ts',
        disposition: 'target_reacquire',
        expectedDigest: digest('f'),
      },
    ],
    contentEvidenceRefs: contentEvidence(),
    externalControlPlaneRefs: [
      {
        system: 'control-plane',
        kind: 'assignment',
        ref: 'external:assignment',
        authoritative: false,
      },
    ],
    humanGateRefs: ['gate:owner-approval'],
    executionRefs: ['execution:bounded'],
    budgetRefs: ['budget:remaining'],
    freshness: {
      sealedAt: '2026-08-10T06:00:00.000Z',
      expiresAt: '2026-08-10T07:00:00.000Z',
      preconditionDigest: digest('9'),
    },
  });
}

function acceptedHandoff(): SessionHandoff {
  const handoff = checkpointedHandoff();
  handoff.seal(digest('1'));
  handoff.offer({ deliveryRef: 'delivery:1', capsuleDigest: digest('1') });
  handoff.accept({
    capsuleDigest: digest('1'),
    target: {
      sessionRef: 'session:target',
      runRef: 'run:target',
      recoveryEpoch: 4,
      coordinatorRef: 'coordinator:target',
      workspaceRef: 'workspace:1',
    },
    observed: {
      checkpointRef: 'checkpoint:source',
      canonicalEventOffset: 44,
      sessionRevision: 9,
      projectionRevision: 9,
      stateDigest: digest('a'),
      sourceRevision: 'commit:source',
      preconditionDigest: digest('9'),
    },
    acceptedClaimRefs: ['claim:target', 'claim:release'],
    resolvedHumanGateRefs: ['gate:owner-approval'],
    recordedAt: '2026-08-10T06:10:00.000Z',
  });
  return handoff;
}

function readinessInput(): SessionHandoffResumeReadinessInput {
  const checkCodes = [
    'capsule_digest',
    'acceptance_binding',
    'checkpoint_freshness',
    'canonical_projection_reconciled',
    'source_claims_released_or_transfer_authorized',
    'target_claims_reacquired',
    'external_control_plane_reconciled',
    'target_run_recorded',
  ] as const;
  const operationKinds = [
    'verify_capsule_digest',
    'revalidate_freshness',
    'reconcile_canonical_projection',
    'release_or_authorize_source_claims',
    'reacquire_target_claims',
    'reconcile_external_control_plane',
    'record_target_run_and_epoch',
  ] as const;
  return {
    reportId: 'readiness:1',
    capsuleDigest: digest('1'),
    evaluatedAt: '2026-08-10T06:20:00.000Z',
    targetSessionRef: 'session:target',
    targetRunRef: 'run:target',
    targetRecoveryEpoch: 4,
    observed: {
      checkpointRef: 'checkpoint:source',
      canonicalEventOffset: 44,
      sessionRevision: 9,
      projectionRevision: 9,
      stateDigest: digest('a'),
      sourceRevision: 'commit:source',
      preconditionDigest: digest('9'),
    },
    readinessChecks: checkCodes.map(code => ({
      code,
      status: 'passed' as const,
      evidenceRefs: [`evidence:${code}`],
    })),
    operationReceipts: operationKinds.map((kind, index) => ({
      sequence: index + 1,
      kind,
      status: 'passed' as const,
      receiptRefs: [`receipt:${kind}`],
    })),
    retryAttempts: [
      {
        taskRef: 'task:unfinished',
        retryOfAttemptRef: 'attempt:source',
        targetAttemptRef: 'attempt:target',
      },
    ],
    reconciledUnknownOutcomeAttemptRefs: [],
    unresolvedHumanGateRefs: [],
  };
}

describe('SessionHandoff', () => {
  it('classifies every managed content kind and never fabricates unavailable reasoning', () => {
    const handoff = checkpointedHandoff();
    const evidence = handoff.capsuleForSeal().contentEvidenceRefs;

    expect(evidence.map(item => item.kind)).toEqual([
      'free_form_reason',
      'natural_language_rationale',
      'provider_exposed_chain_of_thought',
      'raw_prompt',
      'provider_exposed_internal_judgment',
      'lifecycle_narrative',
    ]);
    expect(evidence[2]).toMatchObject({ availability: 'not_exposed' });
    expect(evidence[2]).not.toHaveProperty('contentRef');
    expect(evidence[2]).not.toHaveProperty('contentDigest');

    const fabricated = contentEvidence().map(item => ({ ...item }));
    fabricated[2] = {
      ...fabricated[2]!,
      contentRef: 'content:fabricated',
      contentDigest: digest('8'),
    };
    expect(() =>
      SessionHandoff.checkpoint({
        ...checkpointedHandoff().capsuleForSeal(),
        checkpoint: checkpoint(),
        source: { coordinatorRef: 'coordinator:source', workspaceRef: 'workspace:1' },
        contentEvidenceRefs: fabricated,
      }),
    ).toThrow(SessionHandoffInvariantError);
  });

  it('accepts only the exact offered digest in a distinct fresh target and accepts claims atomically', () => {
    const handoff = checkpointedHandoff();
    handoff.seal(digest('1'));
    handoff.offer({ deliveryRef: 'delivery:1', capsuleDigest: digest('1') });
    const before = handoff.toSnapshot();

    expect(() =>
      handoff.accept({
        ...acceptedHandoff().toSnapshot().acceptance!,
        capsuleDigest: digest('2'),
      }),
    ).toThrow('exact sealed capsule digest');
    expect(handoff.toSnapshot()).toEqual(before);

    expect(() =>
      handoff.accept({
        ...acceptedHandoff().toSnapshot().acceptance!,
        target: {
          ...acceptedHandoff().toSnapshot().acceptance!.target,
          sessionRef: 'session:source',
        },
      }),
    ).toThrow('distinct target session');
    expect(handoff.toSnapshot()).toEqual(before);

    const acceptance = acceptedHandoff().toSnapshot().acceptance!;
    handoff.accept(acceptance);
    handoff.accept(acceptance);
    expect(handoff.toSnapshot().version).toBe(3);
  });

  it('records a closed rejection idempotently without transferring source ownership', () => {
    const handoff = checkpointedHandoff();
    handoff.seal(digest('1'));
    handoff.offer({ deliveryRef: 'delivery:1', capsuleDigest: digest('1') });

    handoff.reject({
      capsuleDigest: digest('1'),
      targetSessionRef: 'session:target',
      rejectionCodes: ['freshness_mismatch'],
      recordedAt: '2026-08-10T06:10:00.000Z',
    });
    handoff.reject({
      capsuleDigest: digest('1'),
      targetSessionRef: 'session:target',
      rejectionCodes: ['freshness_mismatch'],
      recordedAt: '2026-08-10T06:10:00.000Z',
    });

    expect(handoff.toSnapshot()).toMatchObject({
      version: 3,
      lifecycleState: 'rejected',
      acceptance: undefined,
      transfer: undefined,
    });
  });

  it('settles every accepted claim as one immutable transfer before reporting ready to resume', () => {
    const handoff = acceptedHandoff();
    const before = handoff.toSnapshot();
    expect(() =>
      handoff.transfer({
        capsuleDigest: digest('1'),
        settlements: [
          {
            claimRef: 'claim:release',
            disposition: 'release_on_acceptance',
            receiptRef: 'receipt:release',
          },
        ],
        recordedAt: '2026-08-10T06:15:00.000Z',
      }),
    ).toThrow('every accepted claim');
    expect(handoff.toSnapshot()).toEqual(before);

    handoff.transfer({
      capsuleDigest: digest('1'),
      settlements: [
        {
          claimRef: 'claim:release',
          disposition: 'release_on_acceptance',
          receiptRef: 'receipt:release',
        },
        {
          claimRef: 'claim:target',
          disposition: 'target_reacquire',
          receiptRef: 'receipt:target',
        },
      ],
      recordedAt: '2026-08-10T06:15:00.000Z',
    });
    const transferred = handoff.toSnapshot();

    const report = SessionHandoffResumeReadinessPolicy.evaluate(handoff, readinessInput());
    expect(report.toSnapshot()).toMatchObject({
      decision: 'ready_to_resume',
      source: 'report_only',
      nextOperation: 'resume_dispatch',
      findings: [],
    });
    expect(handoff.toSnapshot()).toEqual(transferred);

    handoff.recordResumed(report, {
      resumeReceiptRef: 'receipt:resume-dispatch',
      recordedAt: '2026-08-10T06:21:00.000Z',
    });
    expect(handoff.toSnapshot()).toMatchObject({
      lifecycleState: 'resumed',
      resume: {
        capsuleDigest: digest('1'),
        targetSessionRef: 'session:target',
        readinessReportRef: 'readiness:1',
        resumeReceiptRef: 'receipt:resume-dispatch',
      },
    });
  });

  it('blocks readiness for unresolved human gates, stale capsules, and invalid retry lineage', () => {
    const handoff = acceptedHandoff();
    handoff.transfer({
      capsuleDigest: digest('1'),
      settlements: [
        {
          claimRef: 'claim:release',
          disposition: 'release_on_acceptance',
          receiptRef: 'receipt:release',
        },
        {
          claimRef: 'claim:target',
          disposition: 'target_reacquire',
          receiptRef: 'receipt:target',
        },
      ],
      recordedAt: '2026-08-10T06:15:00.000Z',
    });

    expect(
      SessionHandoffResumeReadinessPolicy.evaluate(handoff, {
        ...readinessInput(),
        unresolvedHumanGateRefs: ['gate:owner-approval'],
      }).decision(),
    ).toBe('blocked_human_gate');
    expect(
      SessionHandoffResumeReadinessPolicy.evaluate(handoff, {
        ...readinessInput(),
        evaluatedAt: '2026-08-10T07:00:00.000Z',
      }).decision(),
    ).toBe('blocked_freshness');
    expect(
      SessionHandoffResumeReadinessPolicy.evaluate(handoff, {
        ...readinessInput(),
        retryAttempts: [
          {
            taskRef: 'task:settled',
            retryOfAttemptRef: 'attempt:settled',
            targetAttemptRef: 'attempt:new',
          },
        ],
      }).decision(),
    ).toBe('blocked_retry_lineage');
  });

  it('keeps inputs and returned snapshots isolated from aggregate state', () => {
    const evidence = contentEvidence().map(item => ({ ...item }));
    const handoff = checkpointedHandoff();
    const snapshot = handoff.toSnapshot();
    (snapshot.capsule.contentEvidenceRefs as ManagedHandoffContentEvidence[])[0] = evidence[2]!;
    (snapshot.capsule.work.nextActions as string[]).push('mutated');

    expect(handoff.capsuleForSeal().contentEvidenceRefs[0]?.kind).toBe('free_form_reason');
    expect(handoff.capsuleForSeal().work.nextActions).toEqual([
      'Revalidate then continue unfinished work',
    ]);
  });
});
