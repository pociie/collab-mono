import { describe, expect, it } from 'vitest';
import type {
  SessionHandoffAggregateSnapshot,
  SessionHandoffCapsuleSnapshot,
} from '../domain/session-handoff/index.js';
import { ManageSessionHandoffUseCase } from '../application/use-cases/session-handoff/manage-session-handoff-use-case.js';
import type { SessionHandoffRepository } from '../application/ports/outbound/session-handoff-repository.js';
import type { SessionHandoffCapsuleDigester } from '../application/ports/outbound/session-handoff-capsule-digester.js';
import type { SealSessionHandoffInput } from '../application/ports/inbound/manage-session-handoff.js';

const sha = (value: string) => `sha256:${value.repeat(64)}` as const;

function sealInput(): SealSessionHandoffInput {
  return {
    handoffId: 'handoff:application',
    handoffMode: 'full_ownership_transfer',
    purpose: 'Resume through provider-neutral application ports',
    checkpoint: {
      checkpointId: 'checkpoint:application',
      checkpointKind: 'pause',
      sessionRef: 'session:source',
      sliceRef: 'slice:application',
      runRef: 'run:source',
      recoveryEpoch: 2,
      canonicalEventOffset: 12,
      sessionSequence: 3,
      sessionRevision: 4,
      projectionRevision: 4,
      stateDigest: 'a'.repeat(64),
      sourceRevisionRef: 'commit:source',
      resourceSnapshots: [],
      validationRefs: [],
      decisionRefs: [],
      externalEffectRefs: [],
      continuationRef: 'continuation:source',
      createdAt: '2026-08-10T06:00:00.000Z',
      createdBy: 'coordinator:source',
    },
    source: { coordinatorRef: 'coordinator:source', workspaceRef: 'workspace:1' },
    targetIntent: { workspaceRef: 'workspace:1', targetConstraintRefs: [] },
    work: {
      settledTaskRefs: [],
      settledOutputRefs: [],
      validationRefs: [],
      pendingAttempts: [],
      blockerRefs: [],
      nextActions: ['Resume accepted work'],
      stopConditions: ['Stop on drift'],
    },
    ownershipClaims: [],
    contentEvidenceRefs: [
      'free_form_reason',
      'natural_language_rationale',
      'provider_exposed_chain_of_thought',
      'raw_prompt',
      'provider_exposed_internal_judgment',
      'lifecycle_narrative',
    ].map(kind => ({
      kind,
      availability: 'not_exposed',
      classification: 'restricted',
      accessPolicyRef: 'access:owner',
      retentionPolicyRef: 'retention:availability-only',
    })) as SealSessionHandoffInput['contentEvidenceRefs'],
    externalControlPlaneRefs: [],
    humanGateRefs: [],
    freshness: {
      sealedAt: '2026-08-10T06:00:00.000Z',
      expiresAt: '2026-08-10T07:00:00.000Z',
      preconditionDigest: sha('b'),
    },
  };
}

class MemoryRepository implements SessionHandoffRepository {
  readonly writes: SessionHandoffAggregateSnapshot[] = [];
  private snapshot?: SessionHandoffAggregateSnapshot;

  async findById(handoffId: string): Promise<SessionHandoffAggregateSnapshot | null> {
    return this.snapshot?.capsule.handoffId === handoffId ? structuredClone(this.snapshot) : null;
  }

  async save(snapshot: SessionHandoffAggregateSnapshot, expectedVersion: number): Promise<void> {
    expect(this.snapshot?.version ?? 0).toBe(expectedVersion);
    this.snapshot = structuredClone(snapshot);
    this.writes.push(structuredClone(snapshot));
  }
}

class FixedDigester implements SessionHandoffCapsuleDigester {
  readonly inputs: SessionHandoffCapsuleSnapshot[] = [];

  async digest(capsule: SessionHandoffCapsuleSnapshot) {
    this.inputs.push(structuredClone(capsule));
    return sha('1');
  }
}

describe('ManageSessionHandoffUseCase', () => {
  it('seals, offers, and accepts through injected provider-neutral ports idempotently', async () => {
    const repository = new MemoryRepository();
    const digester = new FixedDigester();
    const useCase = new ManageSessionHandoffUseCase(repository, digester);

    const sealed = await useCase.seal(sealInput());
    expect(sealed.capsuleDigest).toBe(sha('1'));
    expect(digester.inputs).toHaveLength(1);

    await useCase.offer({
      handoffId: 'handoff:application',
      capsuleDigest: sha('1'),
      deliveryRef: 'delivery:1',
    });
    await useCase.offer({
      handoffId: 'handoff:application',
      capsuleDigest: sha('1'),
      deliveryRef: 'delivery:duplicate',
    });
    const accepted = await useCase.accept({
      handoffId: 'handoff:application',
      capsuleDigest: sha('1'),
      target: {
        sessionRef: 'session:target',
        runRef: 'run:target',
        recoveryEpoch: 3,
        coordinatorRef: 'coordinator:target',
        workspaceRef: 'workspace:1',
      },
      observed: {
        checkpointRef: 'checkpoint:application',
        canonicalEventOffset: 12,
        sessionRevision: 4,
        projectionRevision: 4,
        stateDigest: sha('a'),
        sourceRevision: 'commit:source',
        preconditionDigest: sha('b'),
      },
      acceptedClaimRefs: [],
      resolvedHumanGateRefs: [],
      recordedAt: '2026-08-10T06:10:00.000Z',
    });
    const replayed = await useCase.accept({
      handoffId: 'handoff:application',
      ...accepted.acceptance!,
      recordedAt: '2026-08-10T08:10:00.000Z',
    });
    await expect(
      useCase.accept({
        handoffId: 'handoff:application',
        ...accepted.acceptance!,
        target: {
          ...accepted.acceptance!.target,
          sessionRef: 'session:conflicting-target',
        },
        recordedAt: '2026-08-10T08:11:00.000Z',
      }),
    ).rejects.toThrow('conflicting acceptance');
    await expect(
      useCase.accept({
        handoffId: 'handoff:application',
        ...accepted.acceptance!,
        observed: {
          ...accepted.acceptance!.observed,
          sessionRevision: accepted.acceptance!.observed.sessionRevision + 1,
        },
        recordedAt: '2026-08-10T08:12:00.000Z',
      }),
    ).rejects.toThrow('acceptance freshness');

    expect(accepted.lifecycleState).toBe('accepted');
    expect(replayed).toEqual(accepted);
    expect(replayed.acceptance?.recordedAt).toBe('2026-08-10T06:10:00.000Z');
    expect(repository.writes.map(snapshot => snapshot.lifecycleState)).toEqual([
      'sealed',
      'offered',
      'accepted',
    ]);
    expect(digester.inputs).toHaveLength(7);
  });

  it('returns readiness as a report without persisting or dispatching resume', async () => {
    const repository = new MemoryRepository();
    const useCase = new ManageSessionHandoffUseCase(repository, new FixedDigester());
    await useCase.seal(sealInput());
    await useCase.offer({
      handoffId: 'handoff:application',
      capsuleDigest: sha('1'),
      deliveryRef: 'delivery:1',
    });
    await useCase.accept({
      handoffId: 'handoff:application',
      capsuleDigest: sha('1'),
      target: {
        sessionRef: 'session:target',
        runRef: 'run:target',
        recoveryEpoch: 3,
        coordinatorRef: 'coordinator:target',
        workspaceRef: 'workspace:1',
      },
      observed: {
        checkpointRef: 'checkpoint:application',
        canonicalEventOffset: 12,
        sessionRevision: 4,
        projectionRevision: 4,
        stateDigest: sha('a'),
        sourceRevision: 'commit:source',
        preconditionDigest: sha('b'),
      },
      acceptedClaimRefs: [],
      resolvedHumanGateRefs: [],
      recordedAt: '2026-08-10T06:10:00.000Z',
    });
    await useCase.transfer({
      handoffId: 'handoff:application',
      capsuleDigest: sha('1'),
      settlements: [],
      recordedAt: '2026-08-10T06:11:00.000Z',
    });
    const writesBeforeReadiness = repository.writes.length;
    const codes = [
      'capsule_digest',
      'acceptance_binding',
      'checkpoint_freshness',
      'canonical_projection_reconciled',
      'source_claims_released_or_transfer_authorized',
      'target_claims_reacquired',
      'external_control_plane_reconciled',
      'target_run_recorded',
    ] as const;
    const operations = [
      'verify_capsule_digest',
      'revalidate_freshness',
      'reconcile_canonical_projection',
      'release_or_authorize_source_claims',
      'reacquire_target_claims',
      'reconcile_external_control_plane',
      'record_target_run_and_epoch',
    ] as const;

    const report = await useCase.evaluateResumeReadiness({
      handoffId: 'handoff:application',
      reportId: 'readiness:application',
      capsuleDigest: sha('1'),
      evaluatedAt: '2026-08-10T06:20:00.000Z',
      targetSessionRef: 'session:target',
      targetRunRef: 'run:target',
      targetRecoveryEpoch: 3,
      observed: {
        checkpointRef: 'checkpoint:application',
        canonicalEventOffset: 12,
        sessionRevision: 4,
        projectionRevision: 4,
        stateDigest: sha('a'),
        sourceRevision: 'commit:source',
        preconditionDigest: sha('b'),
      },
      readinessChecks: codes.map(code => ({
        code,
        status: 'passed',
        evidenceRefs: [`evidence:${code}`],
      })),
      operationReceipts: operations.map((kind, index) => ({
        sequence: index + 1,
        kind,
        status: 'passed',
        receiptRefs: [`receipt:${kind}`],
      })),
      retryAttempts: [],
      reconciledUnknownOutcomeAttemptRefs: [],
      unresolvedHumanGateRefs: [],
    });

    expect(report).toMatchObject({
      decision: 'ready_to_resume',
      source: 'report_only',
      nextOperation: 'resume_dispatch',
    });
    expect(repository.writes).toHaveLength(writesBeforeReadiness);
  });
});
