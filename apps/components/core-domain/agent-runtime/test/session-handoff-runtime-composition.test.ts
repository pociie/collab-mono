import { describe, expect, it } from 'vitest';
import { OrcaSessionHandoffEvidenceAdapter } from '../adapters/outbound/session-handoff/orca-session-handoff-evidence-adapter.js';
import { Sha256SessionHandoffCapsuleDigester } from '../adapters/outbound/session-handoff/sha256-session-handoff-capsule-digester.js';
import type { SessionHandoffContentPort } from '../application/ports/outbound/session-handoff-content-port.js';
import type { SessionHandoffRepository } from '../application/ports/outbound/session-handoff-repository.js';
import type {
  SessionHandoffCanonicalRevalidation,
  SessionHandoffModeShadowObservation,
} from '../application/ports/outbound/session-handoff-runtime-ports.js';
import {
  createSessionHandoffRuntime,
  type SessionHandoffManagedContentMaterial,
} from '../composition/session-handoff-runtime.js';
import type {
  SessionHandoffAggregateSnapshot,
  SessionHandoffTargetBinding,
} from '../domain/session-handoff/index.js';
import { HARNESS_EXECUTION_MODES } from '../domain/execution-mode/index.js';
import { sha256 } from './work-history-ledger-test-helpers.js';

const now = '2026-08-10T08:00:00.000Z';
const prefixed = (value: string) => `sha256:${sha256(value)}` as const;

class MemoryRepository implements SessionHandoffRepository {
  private snapshot?: SessionHandoffAggregateSnapshot;
  saveCalls = 0;

  async findById(handoffId: string): Promise<SessionHandoffAggregateSnapshot | null> {
    return this.snapshot?.capsule.handoffId === handoffId ? structuredClone(this.snapshot) : null;
  }

  async save(snapshot: SessionHandoffAggregateSnapshot, expectedVersion: number): Promise<void> {
    if ((this.snapshot?.version ?? 0) !== expectedVersion) throw new Error('revision_conflict');
    this.saveCalls += 1;
    this.snapshot = structuredClone(snapshot);
  }

  resetSaveCalls(): void {
    this.saveCalls = 0;
  }
}

class MemoryContent implements SessionHandoffContentPort {
  readonly writes: string[] = [];

  async store(command: Parameters<SessionHandoffContentPort['store']>[0]) {
    this.writes.push(command.kind);
    return {
      outcome: 'stored' as const,
      evidence: {
        kind: command.kind,
        availability: 'captured' as const,
        classification: command.classification,
        contentRef: `memory:${command.expectedDigest}`,
        contentDigest: command.expectedDigest,
        accessPolicyRef: command.accessPolicyRef,
        retentionPolicyRef: command.retentionPolicyRef,
      },
    };
  }

  async readVerified(): Promise<Uint8Array | null> {
    return null;
  }
}

function canonical(
  target: SessionHandoffTargetBinding = targetBinding(),
): SessionHandoffCanonicalRevalidation {
  return {
    target,
    observed: {
      checkpointRef: 'checkpoint:composition',
      canonicalEventOffset: 22,
      sessionRevision: 7,
      projectionRevision: 7,
      stateDigest: prefixed('state'),
      sourceRevision: 'commit:source',
      preconditionDigest: prefixed('precondition'),
    },
    lifecycleFacts: [{ factRef: 'task:unfinished', state: 'dispatched' }],
    activeClaimRefs: ['claim:source'],
    unresolvedClaimRefs: [],
    evidenceRefs: ['evidence:runtime-ledger'],
    receiptRefs: {
      capsuleDigest: ['receipt:digest'],
      freshness: ['receipt:freshness'],
      canonicalProjection: ['receipt:projection'],
      targetRun: ['receipt:target-run'],
    },
  };
}

function targetBinding() {
  return {
    sessionRef: 'session:target',
    runRef: 'run:target',
    recoveryEpoch: 4,
    coordinatorRef: 'coordinator:target',
    workspaceRef: 'workspace:1',
  } as const;
}

function materials(): readonly SessionHandoffManagedContentMaterial[] {
  const rawPrompt = new TextEncoder().encode('bounded source prompt');
  return [
    {
      kind: 'free_form_reason',
      availability: 'unavailable',
      classification: 'internal',
      accessPolicyRef: 'access:owner',
      retentionPolicyRef: 'retention:availability-only',
    },
    {
      kind: 'natural_language_rationale',
      availability: 'not_exposed',
      classification: 'restricted',
      accessPolicyRef: 'access:owner',
      retentionPolicyRef: 'retention:availability-only',
    },
    {
      kind: 'provider_exposed_chain_of_thought',
      availability: 'not_exposed',
      classification: 'restricted',
      accessPolicyRef: 'access:owner',
      retentionPolicyRef: 'retention:availability-only',
    },
    {
      kind: 'raw_prompt',
      availability: 'captured',
      classification: 'confidential',
      bytes: rawPrompt,
      contentDigest: `sha256:${sha256(rawPrompt)}`,
      accessPolicyRef: 'access:owner',
      retentionPolicyRef: 'retention:short',
      capturedAt: now,
    },
    {
      kind: 'provider_exposed_internal_judgment',
      availability: 'redacted',
      classification: 'restricted',
      accessPolicyRef: 'access:owner',
      retentionPolicyRef: 'retention:availability-only',
    },
    {
      kind: 'lifecycle_narrative',
      availability: 'unavailable',
      classification: 'internal',
      accessPolicyRef: 'access:owner',
      retentionPolicyRef: 'retention:availability-only',
    },
  ];
}

describe('session handoff runtime composition', () => {
  it('rejects a wrong resume digest before effects, then settles only the accepted target after HITL revalidation', async () => {
    const repository = new MemoryRepository();
    const content = new MemoryContent();
    let orcaStatus = 'completed';
    let canonicalTarget: SessionHandoffTargetBinding = {
      ...targetBinding(),
      sessionRef: 'session:stale-target',
    };
    let externalObservationCalls = 0;
    const external = new OrcaSessionHandoffEvidenceAdapter({
      async inspect() {
        externalObservationCalls += 1;
        return {
          observedAt: now,
          tasks: [
            {
              taskId: 'task:unfinished',
              status: orcaStatus,
              dispatchId: 'dispatch:orca',
              evidenceRef: `orca:task:unfinished:${orcaStatus}`,
            },
          ],
        };
      },
    });
    const shadow: SessionHandoffModeShadowObservation[] = [];
    let shadowObservationCalls = 0;
    let targetRevalidationCalls = 0;
    let ownershipSettlementCalls = 0;
    let retrySettlementCalls = 0;
    const runtime = createSessionHandoffRuntime({
      enabled: true,
      repository,
      digester: new Sha256SessionHandoffCapsuleDigester(),
      content,
      targetRevalidation: {
        async revalidate() {
          targetRevalidationCalls += 1;
          return canonical(canonicalTarget);
        },
      },
      externalLifecycleEvidence: external,
      ownershipSettlement: {
        async settle() {
          ownershipSettlementCalls += 1;
          return {
            outcome: 'settled',
            settlements: [
              {
                claimRef: 'claim:source',
                disposition: 'release_on_acceptance',
                receiptRef: 'receipt:claim-source',
              },
            ],
            sourceReceiptRefs: ['receipt:source-release'],
            targetReceiptRefs: ['receipt:target-no-claims'],
          } as const;
        },
      },
      retrySettlement: {
        async createNewSessionAttempts(input) {
          retrySettlementCalls += 1;
          expect(input.settledTaskRefs).toEqual(['task:settled']);
          expect(input.pendingAttempts.map(attempt => attempt.taskRef)).toEqual([
            'task:unfinished',
          ]);
          return {
            outcome: 'settled',
            retryAttempts: [
              {
                taskRef: 'task:unfinished',
                retryOfAttemptRef: 'attempt:source',
                targetAttemptRef: 'attempt:target',
              },
            ],
            reconciledUnknownOutcomeAttemptRefs: [],
            receiptRefs: ['receipt:retry'],
          } as const;
        },
      },
      modeShadowEvidence: {
        observe(observation) {
          shadowObservationCalls += 1;
          shadow.push(structuredClone(observation));
          if (observation.mode === 'investigation') throw new Error('shadow_sink_unavailable');
        },
      },
    })!;

    const contentEvidenceRefs = await runtime.prepareManagedContentEvidence(materials());
    expect(content.writes).toEqual(['raw_prompt']);
    expect(contentEvidenceRefs).toHaveLength(6);
    expect(contentEvidenceRefs[2]).toMatchObject({
      kind: 'provider_exposed_chain_of_thought',
      availability: 'not_exposed',
    });
    expect(contentEvidenceRefs[2]).not.toHaveProperty('contentRef');

    const sealed = await runtime.seal({
      handoffId: 'handoff:composition',
      handoffMode: 'full_ownership_transfer',
      purpose: 'Reconcile and resume unfinished work',
      checkpoint: {
        checkpointId: 'checkpoint:composition',
        checkpointKind: 'pause',
        sessionRef: 'session:source',
        sliceRef: 'slice:composition',
        runRef: 'run:source',
        recoveryEpoch: 3,
        canonicalEventOffset: 22,
        sessionSequence: 6,
        sessionRevision: 7,
        projectionRevision: 7,
        stateDigest: sha256('state'),
        sourceRevisionRef: 'commit:source',
        resourceSnapshots: [],
        validationRefs: ['validation:accepted'],
        decisionRefs: [],
        externalEffectRefs: [],
        continuationRef: 'continuation:source',
        createdAt: now,
        createdBy: 'coordinator:source',
      },
      source: { coordinatorRef: 'coordinator:source', workspaceRef: 'workspace:1' },
      targetIntent: { workspaceRef: 'workspace:1', targetConstraintRefs: [] },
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
        nextActions: ['Retry only unfinished work'],
        stopConditions: ['Stop on lifecycle drift'],
      },
      ownershipClaims: [
        {
          claimRef: 'claim:source',
          resourceRef: 'path:source.ts',
          disposition: 'release_on_acceptance',
          expectedDigest: prefixed('claim'),
        },
      ],
      contentEvidenceRefs,
      externalControlPlaneRefs: [
        {
          system: 'orca',
          kind: 'task',
          ref: 'task:unfinished',
          authoritative: false,
        },
      ],
      humanGateRefs: [],
      freshness: {
        sealedAt: now,
        expiresAt: '2026-08-10T09:00:00.000Z',
        preconditionDigest: prefixed('precondition'),
      },
    });
    await runtime.offer({
      handoffId: sealed.capsule.handoffId,
      capsuleDigest: sealed.capsuleDigest!,
      deliveryRef: 'delivery:composition',
    });

    const blocked = await runtime.acceptAfterRevalidation({
      handoffId: sealed.capsule.handoffId,
      capsuleDigest: sealed.capsuleDigest!,
      target: targetBinding(),
      recordedAt: '2026-08-10T08:10:00.000Z',
      resolvedCapsuleHumanGateRefs: [],
    });
    expect(blocked).toMatchObject({
      status: 'human_gate_required',
      authorityEffect: 'none',
      externalObservation: { system: 'orca', authorityEffect: 'none' },
    });
    if (blocked.status !== 'human_gate_required') throw new Error('expected drift gate');
    expect(await repository.findById(sealed.capsule.handoffId)).toMatchObject({
      lifecycleState: 'offered',
    });

    canonicalTarget = targetBinding();
    const accepted = await runtime.acceptAfterRevalidation({
      handoffId: sealed.capsule.handoffId,
      capsuleDigest: sealed.capsuleDigest!,
      target: targetBinding(),
      recordedAt: '2026-08-10T08:10:00.000Z',
      resolvedCapsuleHumanGateRefs: [],
      resolvedDriftGateRefs: blocked.humanGateRefs,
    });
    expect(accepted.status).toBe('accepted');

    orcaStatus = 'dispatched';
    shadow.length = 0;
    shadowObservationCalls = 0;
    externalObservationCalls = 0;
    targetRevalidationCalls = 0;
    ownershipSettlementCalls = 0;
    retrySettlementCalls = 0;
    repository.resetSaveCalls();
    await expect(
      runtime.prepareResume({
        handoffId: sealed.capsule.handoffId,
        capsuleDigest: prefixed('wrong-capsule'),
        target: targetBinding(),
        reportId: 'readiness:wrong-capsule',
        evaluatedAt: '2026-08-10T08:18:00.000Z',
        shadowModes: [
          { mode: 'communication', status: 'matched', evidenceRefs: ['mode:communication'] },
        ],
      }),
    ).rejects.toThrow('operation must bind the exact sealed capsule digest');
    expect({
      shadow: shadowObservationCalls,
      external: externalObservationCalls,
      target: targetRevalidationCalls,
      ownership: ownershipSettlementCalls,
      retry: retrySettlementCalls,
      lifecycle: repository.saveCalls,
    }).toEqual({
      shadow: 0,
      external: 0,
      target: 0,
      ownership: 0,
      retry: 0,
      lifecycle: 0,
    });

    const unacceptedTarget: SessionHandoffTargetBinding = {
      ...targetBinding(),
      sessionRef: 'session:unaccepted-target',
      runRef: 'run:unaccepted-target',
      recoveryEpoch: 5,
      coordinatorRef: 'coordinator:unaccepted-target',
    };
    canonicalTarget = unacceptedTarget;
    const rejectedTarget = await runtime.prepareResume({
      handoffId: sealed.capsule.handoffId,
      capsuleDigest: sealed.capsuleDigest!,
      target: unacceptedTarget,
      reportId: 'readiness:unaccepted-target',
      evaluatedAt: '2026-08-10T08:19:00.000Z',
    });
    expect(rejectedTarget).toMatchObject({
      status: 'human_gate_required',
      failureCode: 'accepted_target_binding_mismatch',
      authorityEffect: 'none',
    });
    if (rejectedTarget.status !== 'human_gate_required') {
      throw new Error('expected accepted target binding mismatch');
    }
    const stillRejectedTarget = await runtime.prepareResume({
      handoffId: sealed.capsule.handoffId,
      capsuleDigest: sealed.capsuleDigest!,
      target: unacceptedTarget,
      reportId: 'readiness:unaccepted-target-replay',
      evaluatedAt: '2026-08-10T08:19:30.000Z',
      resolvedDriftGateRefs: rejectedTarget.humanGateRefs,
    });
    expect(stillRejectedTarget).toMatchObject({
      status: 'human_gate_required',
      failureCode: 'accepted_target_binding_mismatch',
      authorityEffect: 'none',
    });
    expect(ownershipSettlementCalls).toBe(0);
    expect(retrySettlementCalls).toBe(0);
    expect(await repository.findById(sealed.capsule.handoffId)).toMatchObject({
      version: 3,
      lifecycleState: 'accepted',
      acceptance: { target: targetBinding() },
      transfer: undefined,
    });

    canonicalTarget = targetBinding();
    shadow.length = 0;
    const prepared = await runtime.prepareResume({
      handoffId: sealed.capsule.handoffId,
      capsuleDigest: sealed.capsuleDigest!,
      target: targetBinding(),
      reportId: 'readiness:composition',
      evaluatedAt: '2026-08-10T08:20:00.000Z',
      shadowModes: [
        { mode: 'communication', status: 'matched', evidenceRefs: ['mode:communication'] },
      ],
    });
    expect(prepared).toMatchObject({
      status: 'report_ready',
      report: { decision: 'ready_to_resume', source: 'report_only' },
      shadowDelivery: {
        status: 'failed',
        failureCodes: ['shadow_sink_unavailable'],
        authorityEffect: 'none',
      },
      authorityEffect: 'none',
    });
    expect(ownershipSettlementCalls).toBe(1);
    expect(retrySettlementCalls).toBe(1);
    expect(shadow.map(observation => observation.mode)).toEqual(HARNESS_EXECUTION_MODES);
    expect(shadow.every(observation => observation.reportOnly)).toBe(true);
    expect(
      shadow.every(
        observation =>
          observation.currentExecutableSelectionEffect === 'none' &&
          observation.authorityEffect === 'none',
      ),
    ).toBe(true);
    expect(shadow[0]).not.toHaveProperty('providerId');
    expect(shadow[0]).not.toHaveProperty('modelId');
  });

  it('is a disabled no-op and contains Orca read failures as non-authoritative unavailable evidence', async () => {
    expect(createSessionHandoffRuntime()).toBeUndefined();
    const adapter = new OrcaSessionHandoffEvidenceAdapter({
      async inspect() {
        throw new Error('orca_unreachable');
      },
    });
    const observation = await adapter.observe({
      handoff: {
        version: 1,
        lifecycleState: 'sealed',
        capsule: {
          schemaVersion: 1,
          handoffId: 'handoff:orca-failure',
          handoffMode: 'full_ownership_transfer',
          state: 'sealed',
          purpose: 'Observe only',
          source: {
            sessionRef: 'session:source',
            runRef: 'run:source',
            recoveryEpoch: 0,
            coordinatorRef: 'coordinator:source',
            workspaceRef: 'workspace:1',
            sourceRevision: 'commit:source',
          },
          targetIntent: {
            requiresDistinctSession: true,
            providerIndependent: true,
            workspaceRef: 'workspace:1',
            targetConstraintRefs: [],
          },
          checkpoint: {
            checkpointRef: 'checkpoint:1',
            canonicalEventOffset: 0,
            sessionRevision: 0,
            projectionRevision: 0,
            stateDigest: prefixed('state'),
            continuationRef: 'continuation:1',
          },
          work: {
            settledTaskRefs: [],
            settledOutputRefs: [],
            validationRefs: [],
            pendingAttempts: [],
            blockerRefs: [],
            nextActions: ['Observe'],
            stopConditions: ['Stop'],
          },
          ownershipClaims: [],
          contentEvidenceRefs: [],
          externalControlPlaneRefs: [
            { system: 'orca', kind: 'task', ref: 'task:1', authoritative: false },
          ],
          humanGateRefs: [],
          executionRefs: [],
          budgetRefs: [],
          freshness: {
            sealedAt: now,
            expiresAt: '2026-08-10T09:00:00.000Z',
            preconditionDigest: prefixed('precondition'),
          },
        },
        capsuleDigest: prefixed('capsule'),
      },
      target: targetBinding(),
    });
    expect(observation).toEqual({
      status: 'unavailable',
      system: 'orca',
      reason: 'orca_unreachable',
      evidenceRefs: [],
      authorityEffect: 'none',
    });
  });
});
