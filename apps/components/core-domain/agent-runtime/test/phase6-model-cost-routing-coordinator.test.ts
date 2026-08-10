import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Runner, Usage } from '@openai/agents';
import { contextAssemblyManifestProjection } from '../application/chat-runtime-assembly.js';
import { createChatRuntimeManifestSnapshot } from '../application/chat-runtime-manifest.js';
import type { AgentRuntimeDriverExecutionInput } from '../application/ports/outbound/agent-runtime-driver.js';
import { providerHostReady } from '../application/model-execution/provider-host-enforcement.js';
import {
  phase6ContinuationState,
  Phase6ModelCostRoutingCoordinator,
  type Phase6AttemptEvidence,
  type Phase6CanaryExecutionInput,
} from '../application/model-execution/phase6-model-cost-routing-coordinator.js';
import type { ShadowModelCostSelectionInput } from '../application/model-execution/shadow-model-cost-selection.js';
import { ShadowModelCostSelectionUseCase } from '../application/model-execution/shadow-model-cost-selection.js';
import type { Phase6CanaryPersistenceContext } from '../application/model-execution/bounded-model-cost-routing-rollout.js';
import { createSqliteModelCostSessionStore } from '../adapters/outbound/session-store/sqlite-model-cost-session-store.js';
import { createSqliteSessionStore } from '../adapters/outbound/session-store/sqlite-session-store.js';
import { runtimeExecutionPreparationUseCases } from '../composition/runtime-execution-preparation.js';
import { createContextAssemblyPlan } from '../composition/context-assembly.js';
import { OpenAIAgentsRuntimeDriver } from '../adapters/outbound/model-execution/openai-agents-runtime-driver.js';

const roots: string[] = [];
const observedAt = '2026-08-10T09:00:00.000Z';
const activationEvidenceRefs = [
  'phaseRef:phase6',
  'humanApproval:conversation:2026-08-10',
  'flagVersion:COLLAB_MODEL_COST_ROUTING_ROLLOUT_V1',
  'cohort:communication',
  'budgetOwner:judangs',
  'maxEstimatedCostPerCallUsd:0.02',
  'maxActualCostPerAssignmentUsd:0.04',
  'maxActualCostPerPhaseUsd:5.00',
  'warningRatio:0.75',
  'maxReasoningEffortEnabled:false',
  'cohortExpansion:manual-only',
  'baseline_failure_rate_percentage_points:100',
] as const;

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe('Phase6ModelCostRoutingCoordinator', () => {
  it('persists eligibility, caps, requested identity, paid usage, outcome, and rebuildable facts', async () => {
    const { store, coordinator } = await fixture();
    const prepared = await coordinator.prepare(execution());
    expect(prepared.status).toBe('dispatch');
    if (prepared.status !== 'dispatch') return;

    const disposition = await coordinator.completeAttempt(
      prepared.token,
      evidence({ returnedModelId: 'gpt-5.6-terra' }),
    );
    expect(disposition.action).toBe('complete');
    const snapshot = await store.read('session-1');
    expect(snapshot.records.map(entry => entry.record.kind)).toEqual([
      'model_workload_facts',
      'model_cost_envelope',
      'model_policy_decision',
      'model_usage_observation',
      'model_cost_outcome',
    ]);
    expect(snapshot.records[2]!.record).toMatchObject({
      kind: 'model_policy_decision',
      facts: { selectedModelId: 'gpt-5.6-terra' },
      catalogRevision: 'catalog/v1',
      pricingRevision: 'pricing/v1',
      projectionRevision: 6,
    });
    expect(snapshot.summaries).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          scopeKind: 'assignment',
          paidAttemptCount: 1,
          acceptedTaskCount: 1,
          totalPaidCostMicrousd: 20_000,
        }),
      ]),
    );
    expect(await store.rebuildProjections({ sessionId: 'session-1' })).toMatchObject({
      sessionIds: ['session-1'],
      sourceHighWaterOffset: 6,
    });
    store.close();
  });

  it('records paid failures, rejects duplicate fingerprints, and keeps unknown cost null', async () => {
    const { store, coordinator } = await fixture();
    const first = await coordinator.prepare(execution());
    if (first.status !== 'dispatch') throw new Error('expected dispatch');
    const firstFailure = evidence({
      returnedModelId: 'gpt-5.6-terra',
      outputContractPassed: false,
      validationPassed: false,
      failureAttribution: 'model_quality_gap',
      failureFingerprintRef: 'fingerprint:quality-1',
    });
    expect(await coordinator.completeAttempt(first.token, quarterCost(firstFailure))).toEqual({
      action: 'escalate_once',
      failureFingerprintRef: 'fingerprint:quality-1',
    });

    const second = await coordinator.prepare(
      execution({ attemptRef: 'attempt-2', attemptNumber: 2 }),
    );
    if (second.status !== 'dispatch') throw new Error('expected dispatch');
    expect(
      await coordinator.completeAttempt(
        second.token,
        quarterCost(
          evidence({
            returnedModelId: 'gpt-5.6-terra',
            outputContractPassed: false,
            validationPassed: false,
            failureAttribution: 'model_quality_gap',
            failureFingerprintRef: 'fingerprint:quality-1',
          }),
        ),
      ),
    ).toEqual({ action: 'stop_cohort', reason: 'DUPLICATE_FINGERPRINT' });

    const unresolved = await coordinator.prepare(
      execution({ attemptRef: 'attempt-3', attemptNumber: 3 }),
    );
    if (unresolved.status !== 'dispatch') throw new Error('expected dispatch');
    expect(
      await coordinator.completeAttempt(
        unresolved.token,
        quarterCost(
          evidence({
            returnedModelId: 'gpt-5.6-terra',
            outputContractPassed: false,
            validationPassed: false,
            failureAttribution: 'model_quality_gap',
            failureFingerprintRef: 'fingerprint:quality-2',
          }),
        ),
      ),
    ).toEqual({ action: 'ask_human', owner: 'judangs', reason: 'SECOND_UNRESOLVED_ATTEMPT' });

    const unknown = await coordinator.prepare(
      execution({ attemptRef: 'attempt-4', attemptNumber: 4, assignmentId: 'assignment-2' }),
    );
    if (unknown.status !== 'dispatch') throw new Error('expected dispatch');
    expect(
      await coordinator.completeAttempt(unknown.token, {
        ...evidence({ returnedModelId: 'gpt-5.6-terra' }),
        normalizedUsage: {
          requestedModelId: 'gpt-5.6-terra',
          returnedModelId: 'gpt-5.6-terra',
          usage: {},
          latencyMs: 10,
          unknownFields: ['usage'],
        },
      }),
    ).toEqual({ action: 'stop_cohort', reason: 'UNKNOWN_ACTUAL_COST' });
    const snapshot = await store.read('session-1');
    const phase = snapshot.summaries.find(summary => summary.scopeKind === 'phase');
    expect(phase).toMatchObject({ paidAttemptCount: 4, totalPaidCostMicrousd: null });
    await expect(
      coordinator.prepare(
        execution({ attemptRef: 'attempt-5', attemptNumber: 5, assignmentId: 'assignment-3' }),
      ),
    ).rejects.toMatchObject({
      reason: 'UNKNOWN_ACTUAL_COST',
    });
    store.close();
  });

  it('withholds success on exact identity mismatch even when both models are catalog members', async () => {
    const { store, coordinator } = await fixture();
    const prepared = await coordinator.prepare(execution());
    if (prepared.status !== 'dispatch') throw new Error('expected dispatch');
    expect(
      await coordinator.completeAttempt(
        prepared.token,
        evidence({ returnedModelId: 'gpt-5.6-sol' }),
      ),
    ).toEqual({ action: 'stop_cohort', reason: 'RETURNED_IDENTITY_MISMATCH' });
    expect((await store.read('session-1')).records[3]!.record).toMatchObject({
      kind: 'model_usage_observation',
      facts: {
        requestedModelId: 'gpt-5.6-terra',
        returnedModelId: 'gpt-5.6-sol',
      },
    });
    store.close();
  });

  it('serializes reservations, preserves idempotency, and rejects a concurrent cap overflow', async () => {
    const { store, coordinator } = await fixture();
    const attempts = await Promise.allSettled([
      coordinator.prepare(execution()),
      coordinator.prepare(execution({ attemptRef: 'attempt-2', attemptNumber: 2 })),
      coordinator.prepare(execution({ attemptRef: 'attempt-3', attemptNumber: 3 })),
    ]);
    expect(attempts.filter(result => result.status === 'fulfilled')).toHaveLength(2);
    expect(attempts.filter(result => result.status === 'rejected')).toHaveLength(1);
    expect(attempts[2]).toMatchObject({
      status: 'rejected',
      reason: expect.objectContaining({ reason: 'ASSIGNMENT_CAP_EXCEEDED' }),
    });
    const repeated = await coordinator.prepare(execution());
    expect(repeated.status).toBe('dispatch');
    expect(
      (await store.read('session-1')).records.filter(
        entry => entry.record.kind === 'model_policy_decision',
      ),
    ).toHaveLength(2);
    store.close();
  });

  it('rehydrates rollback from canonical facts in a fresh coordinator and session', async () => {
    const { root, store, coordinator } = await fixture();
    await coordinator.rollback({
      context: persistence(),
      requestedModelId: 'gpt-5.6-terra',
      observedAt: '2026-08-10T09:01:00.000Z',
      reasonRef: 'operator:restart-proof',
    });
    const freshStore = createSqliteModelCostSessionStore({
      dbPath: join(root, '.collab', 'memory', 'session.db'),
    });
    const fresh = new Phase6ModelCostRoutingCoordinator(freshStore);
    await expect(
      fresh.prepare(
        execution({
          sessionId: 'session-after-restart',
          assignmentId: 'assignment-after-restart',
          attemptRef: 'attempt-after-restart',
          correlationId: 'correlation-after-restart',
        }),
      ),
    ).resolves.toMatchObject({ status: 'legacy', admission: { reason: 'ROLLOUT_OFF' } });
    expect(fresh.isRollbackActive('phase-6')).toBe(true);
    freshStore.close();
    store.close();
  });

  it('derives outstanding reservations across fresh stores and keeps duplicate prepare idempotent', async () => {
    const { root, store, coordinator } = await fixture();
    const first = await coordinator.prepare(execution());
    if (first.status !== 'dispatch') throw new Error('expected first reservation');
    const dbPath = join(root, '.collab', 'memory', 'session.db');
    const secondStore = createSqliteModelCostSessionStore({ dbPath });
    const thirdStore = createSqliteModelCostSessionStore({ dbPath });
    const second = new Phase6ModelCostRoutingCoordinator(secondStore);
    const third = new Phase6ModelCostRoutingCoordinator(thirdStore);
    const attempts = await Promise.allSettled([
      second.prepare(execution({ attemptRef: 'attempt-2', attemptNumber: 2 })),
      third.prepare(execution({ attemptRef: 'attempt-3', attemptNumber: 3 })),
    ]);
    expect(attempts.filter(result => result.status === 'fulfilled')).toHaveLength(1);
    expect(attempts.filter(result => result.status === 'rejected')).toHaveLength(1);
    const duplicate = await third.prepare(execution());
    expect(duplicate).toMatchObject({
      status: 'dispatch',
      token: { id: first.token.id, reservationRecordId: first.token.reservationRecordId },
    });
    expect(
      (await store.readPhase('phase-6')).records.filter(
        entry => entry.record.kind === 'model_policy_decision',
      ),
    ).toHaveLength(2);
    thirdStore.close();
    secondStore.close();
    store.close();
  });

  it('rejects cross-session actual plus reservation cost for one assignment after restart', async () => {
    const { root, store, coordinator } = await fixture();
    const first = await coordinator.prepare(
      execution({
        sessionId: 'request-1',
        runId: 'run-request-1',
        assignmentId: 'assignment-shared',
        correlationId: 'correlation-request-1',
        attemptRef: 'attempt-request-1',
      }),
    );
    if (first.status !== 'dispatch') throw new Error('expected first reservation');
    const baseEvidence = evidence({ returnedModelId: 'gpt-5.6-terra' });
    const thirtyThousandMicrousd: Phase6AttemptEvidence = {
      ...baseEvidence,
      normalizedUsage: {
        ...baseEvidence.normalizedUsage,
        usage: { ...baseEvidence.normalizedUsage.usage, inputTokens: 1_500 },
      },
    };
    await expect(coordinator.completeAttempt(first.token, thirtyThousandMicrousd)).resolves.toEqual(
      {
        action: 'complete',
        warning: true,
      },
    );

    const restartedStore = createSqliteModelCostSessionStore({
      dbPath: join(root, '.collab', 'memory', 'session.db'),
    });
    const restarted = new Phase6ModelCostRoutingCoordinator(restartedStore);
    await expect(
      restarted.prepare(
        execution({
          sessionId: 'request-2',
          runId: 'run-request-2',
          assignmentId: 'assignment-shared',
          correlationId: 'correlation-request-2',
          attemptRef: 'attempt-request-2',
        }),
      ),
    ).resolves.toMatchObject({
      status: 'legacy',
      admission: { reason: 'ASSIGNMENT_CAP_EXCEEDED' },
    });
    await expect(
      restarted.prepare(
        execution({
          sessionId: 'request-2',
          runId: 'run-request-2',
          assignmentId: 'assignment-other',
          correlationId: 'correlation-other',
          attemptRef: 'attempt-other',
        }),
      ),
    ).resolves.toMatchObject({ status: 'dispatch' });
    restartedStore.close();
    store.close();
  });

  it('serializes outstanding reservations for one assignment across sessions and stores', async () => {
    const { root, store } = await fixture();
    const dbPath = join(root, '.collab', 'memory', 'session.db');
    const stores = [
      createSqliteModelCostSessionStore({ dbPath }),
      createSqliteModelCostSessionStore({ dbPath }),
      createSqliteModelCostSessionStore({ dbPath }),
    ];
    const coordinators = stores.map(value => new Phase6ModelCostRoutingCoordinator(value));
    const attempts = await Promise.allSettled(
      coordinators.map((coordinator, index) =>
        coordinator.prepare(
          execution({
            sessionId: `reservation-session-${index + 1}`,
            runId: `reservation-run-${index + 1}`,
            assignmentId: 'assignment-concurrent',
            correlationId: `reservation-correlation-${index + 1}`,
            attemptRef: `reservation-attempt-${index + 1}`,
          }),
        ),
      ),
    );
    expect(attempts.filter(result => result.status === 'fulfilled')).toHaveLength(2);
    expect(attempts.filter(result => result.status === 'rejected')).toHaveLength(1);
    expect(attempts).toContainEqual({
      status: 'rejected',
      reason: expect.objectContaining({ reason: 'ASSIGNMENT_CAP_EXCEEDED' }),
    });
    for (const value of stores) value.close();
    store.close();
  });

  it('applies the post-attempt assignment hard cap across sessions without merging assignments', async () => {
    const { root, store } = await fixture();
    const dbPath = join(root, '.collab', 'memory', 'session.db');
    const leftStore = createSqliteModelCostSessionStore({ dbPath });
    const rightStore = createSqliteModelCostSessionStore({ dbPath });
    const left = new Phase6ModelCostRoutingCoordinator(leftStore);
    const right = new Phase6ModelCostRoutingCoordinator(rightStore);
    const leftPrepared = await left.prepare(
      execution({
        sessionId: 'actual-left',
        runId: 'actual-run-left',
        assignmentId: 'assignment-post-attempt',
        correlationId: 'actual-correlation-left',
        attemptRef: 'actual-attempt-left',
      }),
    );
    const rightPrepared = await right.prepare(
      execution({
        sessionId: 'actual-right',
        runId: 'actual-run-right',
        assignmentId: 'assignment-post-attempt',
        correlationId: 'actual-correlation-right',
        attemptRef: 'actual-attempt-right',
      }),
    );
    if (leftPrepared.status !== 'dispatch' || rightPrepared.status !== 'dispatch') {
      throw new Error('expected cross-session reservations');
    }
    const baseEvidence = evidence({ returnedModelId: 'gpt-5.6-terra' });
    await expect(
      left.completeAttempt(leftPrepared.token, {
        ...baseEvidence,
        normalizedUsage: {
          ...baseEvidence.normalizedUsage,
          usage: { ...baseEvidence.normalizedUsage.usage, inputTokens: 1_500 },
        },
      }),
    ).resolves.toMatchObject({ action: 'complete' });
    await expect(
      right.completeAttempt(rightPrepared.token, {
        ...baseEvidence,
        observedAt: '2026-08-10T09:00:02.000Z',
      }),
    ).resolves.toEqual({ action: 'ask_human', owner: 'judangs', reason: 'HARD_CAP' });

    await expect(
      new Phase6ModelCostRoutingCoordinator(store).prepare(
        execution({
          sessionId: 'actual-other',
          runId: 'actual-run-other',
          assignmentId: 'assignment-other',
          correlationId: 'actual-correlation-other',
          attemptRef: 'actual-attempt-other',
        }),
      ),
    ).resolves.toMatchObject({ status: 'legacy', admission: { reason: 'ROLLOUT_OFF' } });
    leftStore.close();
    rightStore.close();
    store.close();
  });

  it('namespaces equal correlation and attempt references across sessions', async () => {
    const { store, coordinator } = await fixture();
    const first = await coordinator.prepare(execution());
    const second = await coordinator.prepare(execution({ sessionId: 'session-2', runId: 'run-2' }));
    if (first.status !== 'dispatch' || second.status !== 'dispatch') {
      throw new Error('expected both session-scoped reservations');
    }
    expect(second.token.id).not.toBe(first.token.id);
    expect(second.token.context.correlationId).toBe(first.token.context.correlationId);
    expect(second.token.context.attemptRef).toBe(first.token.context.attemptRef);
    store.close();
  });

  it('enforces the post-attempt hard cap from phase-wide facts across concurrent sessions and restart', async () => {
    const { root, store } = await fixture();
    await store.append(phaseUsageRecord('phase-preseed', 4_959_999));
    const dbPath = join(root, '.collab', 'memory', 'session.db');
    const leftStore = createSqliteModelCostSessionStore({ dbPath });
    const rightStore = createSqliteModelCostSessionStore({ dbPath });
    const left = new Phase6ModelCostRoutingCoordinator(leftStore);
    const right = new Phase6ModelCostRoutingCoordinator(rightStore);
    const leftPrepared = await left.prepare(
      execution({
        sessionId: 'phase-left',
        assignmentId: 'assignment-left',
        runId: 'run-left',
        correlationId: 'correlation-left',
        attemptRef: 'attempt-left',
      }),
    );
    const rightPrepared = await right.prepare(
      execution({
        sessionId: 'phase-right',
        assignmentId: 'assignment-right',
        runId: 'run-right',
        correlationId: 'correlation-right',
        attemptRef: 'attempt-right',
      }),
    );
    if (leftPrepared.status !== 'dispatch' || rightPrepared.status !== 'dispatch') {
      throw new Error('expected both phase-wide reservations');
    }
    const baseEvidence = evidence({ returnedModelId: 'gpt-5.6-terra' });
    const fortyThousandMicrousd: Phase6AttemptEvidence = {
      ...baseEvidence,
      normalizedUsage: {
        ...baseEvidence.normalizedUsage,
        usage: { ...baseEvidence.normalizedUsage.usage, inputTokens: 2_000 },
      },
    };
    const dispositions = await Promise.all([
      left.completeAttempt(leftPrepared.token, fortyThousandMicrousd),
      right.completeAttempt(rightPrepared.token, {
        ...fortyThousandMicrousd,
        observedAt: '2026-08-10T09:00:02.000Z',
      }),
    ]);
    expect(dispositions).toContainEqual({
      action: 'ask_human',
      owner: 'judangs',
      reason: 'HARD_CAP',
    });
    expect(
      (await store.readPhase('phase-6')).records.some(
        entry =>
          entry.record.kind === 'model_cost_outcome' &&
          entry.record.facts.evidenceRefs.includes('canary:canonical_hard_cap'),
      ),
    ).toBe(true);

    const restartedStore = createSqliteModelCostSessionStore({ dbPath });
    await expect(
      new Phase6ModelCostRoutingCoordinator(restartedStore).prepare(
        execution({
          sessionId: 'phase-after-restart',
          assignmentId: 'assignment-after-restart',
          runId: 'run-after-restart',
          correlationId: 'correlation-after-restart',
          attemptRef: 'attempt-after-restart',
        }),
      ),
    ).resolves.toMatchObject({ status: 'legacy', admission: { reason: 'ROLLOUT_OFF' } });
    restartedStore.close();
    rightStore.close();
    leftStore.close();
    store.close();
  });

  it('rejects spoofed approval and cost fields without a canonical human activation record', async () => {
    const root = mkdtempSync(join(tmpdir(), 'phase6-model-cost-routing-no-approval-'));
    roots.push(root);
    const dbPath = join(root, '.collab', 'memory', 'session.db');
    mkdirSync(join(root, '.collab', 'memory'), { recursive: true });
    const store = createSqliteModelCostSessionStore({ dbPath });
    const coordinator = new Phase6ModelCostRoutingCoordinator(store);
    const spoofed = execution();
    expect(spoofed.admissionInput.activationRef).toBe('decision:phase6:activation-approved');
    await expect(coordinator.prepare(spoofed)).resolves.toMatchObject({
      status: 'legacy',
      admission: { reason: 'ACTIVATION_NOT_APPROVED' },
    });
    expect(
      (await store.read('session-1')).records.some(
        entry => entry.record.kind === 'model_policy_decision',
      ),
    ).toBe(false);
    store.close();
  });

  it('bridges only the exact canonical human decision into an idempotent activation fact', async () => {
    const { root, store, coordinator } = await fixture();
    await expect(coordinator.prepare(execution())).resolves.toMatchObject({ status: 'dispatch' });
    const activation = (await store.readPhase('phase-6')).records.filter(
      entry => entry.record.recordId === 'decision:phase6:activation-approved',
    );
    expect(activation).toHaveLength(1);
    expect(activation[0]!.record).toMatchObject({
      kind: 'model_cost_outcome',
      facts: {
        action: 'accept',
        evidenceRefs: expect.arrayContaining(['human:judangs', 'activation:communication']),
      },
    });

    const freshStore = createSqliteModelCostSessionStore({
      dbPath: join(root, '.collab', 'memory', 'session.db'),
    });
    const fresh = new Phase6ModelCostRoutingCoordinator(freshStore);
    await expect(fresh.prepare(execution())).resolves.toMatchObject({ status: 'dispatch' });
    expect(
      (await freshStore.readPhase('phase-6')).records.filter(
        entry => entry.record.recordId === 'decision:phase6:activation-approved',
      ),
    ).toHaveLength(1);
    freshStore.close();
    store.close();
  });

  it.each([
    ['wrong session', { sessionId: 'wrong-session' }],
    ['assigned decision', { assignmentId: 'assignment-1' }],
    ['wrong kind', { kind: 'phase_acceptance/v1' }],
    ['non-human authority', { authority: 'orchestrator' }],
    ['non-accepted outcome', { outcome: 'rejected' }],
    [
      'wrong rollout flag',
      {
        evidenceRefs: activationEvidenceRefs.map(ref =>
          ref.startsWith('flagVersion:') ? 'flagVersion:UNTRUSTED' : ref,
        ),
      },
    ],
    [
      'wrong cohort',
      {
        evidenceRefs: activationEvidenceRefs.map(ref =>
          ref.startsWith('cohort:') ? 'cohort:investigation' : ref,
        ),
      },
    ],
    [
      'wrong budget',
      {
        evidenceRefs: activationEvidenceRefs.map(ref =>
          ref.startsWith('maxActualCostPerPhaseUsd:') ? 'maxActualCostPerPhaseUsd:50.00' : ref,
        ),
      },
    ],
  ] as const)('rejects canonical activation evidence with %s', async (_label, overrides) => {
    const root = mkdtempSync(join(tmpdir(), 'phase6-model-cost-routing-bad-approval-'));
    roots.push(root);
    const dbPath = join(root, '.collab', 'memory', 'session.db');
    mkdirSync(join(root, '.collab', 'memory'), { recursive: true });
    const store = createSqliteModelCostSessionStore({ dbPath });
    await appendActivationDecision(dbPath, overrides);
    await expect(
      new Phase6ModelCostRoutingCoordinator(store).prepare(execution()),
    ).resolves.toMatchObject({
      status: 'legacy',
      admission: { reason: 'ACTIVATION_NOT_APPROVED' },
    });
    expect(
      (await store.readPhase('phase-6')).records.some(
        entry => entry.record.recordId === 'decision:phase6:activation-approved',
      ),
    ).toBe(false);
    store.close();
  });

  it('rejects malformed canonical activation evidence', async () => {
    const root = mkdtempSync(join(tmpdir(), 'phase6-model-cost-routing-malformed-approval-'));
    roots.push(root);
    const dbPath = join(root, '.collab', 'memory', 'session.db');
    mkdirSync(join(root, '.collab', 'memory'), { recursive: true });
    const store = createSqliteModelCostSessionStore({ dbPath });
    await appendActivationDecision(dbPath, {
      evidenceRefs: ['phaseRef:phase6', 42] as unknown as readonly string[],
    });
    await expect(
      new Phase6ModelCostRoutingCoordinator(store).prepare(execution()),
    ).resolves.toMatchObject({
      status: 'legacy',
      admission: { reason: 'ACTIVATION_NOT_APPROVED' },
    });
    store.close();
  });

  it.each([
    ['surface', { surface: 'strands_agents_sdk' as const, framework: 'strands' as const }],
    ['provider', { modelProviderId: 'not-openai' }],
    ['model', { model: 'gpt-5.6-sol' }],
    ['reasoning effort', { reasoningEffort: 'high' as const }],
  ])(
    'rejects a policy dispatch whose effective %s is not exactly pinned',
    async (_field, change) => {
      const { store, coordinator } = await fixture();
      const baseline = execution();
      await expect(
        coordinator.prepare({
          ...baseline,
          effectiveSelection: { ...baseline.effectiveSelection, ...change },
        }),
      ).rejects.toMatchObject({ reason: 'EFFECTIVE_SELECTION_NOT_PINNED' });
      expect(
        (await store.read('session-1')).records.some(
          entry =>
            entry.record.kind === 'model_cost_outcome' &&
            entry.record.facts.evidenceRefs.includes('predispatch:EFFECTIVE_SELECTION_NOT_PINNED'),
        ),
      ).toBe(true);
      store.close();
    },
  );

  it('uses canonical observations to stop after a greater-than-two-point regression', async () => {
    const root = mkdtempSync(join(tmpdir(), 'phase6-model-cost-routing-regression-'));
    roots.push(root);
    const memoryRoot = join(root, '.collab', 'memory');
    mkdirSync(memoryRoot, { recursive: true });
    const dbPath = join(memoryRoot, 'session.db');
    const store = createSqliteModelCostSessionStore({ dbPath });
    await appendActivationDecision(dbPath, {
      createdAt: '2026-08-05T09:00:00.000Z',
      evidenceRefs: activationEvidenceRefs.filter(
        ref => ref !== 'baseline_failure_rate_percentage_points:100',
      ),
    });
    const coordinator = new Phase6ModelCostRoutingCoordinator(store);
    const prepared = await coordinator.prepare(execution());
    if (prepared.status !== 'dispatch') throw new Error('expected initial canary dispatch');
    await coordinator.completeAttempt(
      prepared.token,
      quarterCost(
        evidence({
          returnedModelId: 'gpt-5.6-terra',
          outputContractPassed: false,
          validationPassed: false,
        }),
      ),
    );
    const afterRegression = await new Phase6ModelCostRoutingCoordinator(store).prepare(
      execution({ attemptRef: 'attempt-2', attemptNumber: 2 }),
    );
    expect(afterRegression).toMatchObject({
      status: 'legacy',
      admission: { reason: 'ROLLOUT_OFF' },
    });
    expect(
      (await store.readPhase('phase-6')).records.some(
        entry =>
          entry.record.kind === 'model_cost_outcome' &&
          entry.record.facts.evidenceRefs.includes('canary:failure_rate_regression'),
      ),
    ).toBe(true);
    store.close();
  });

  it('requires a trusted current-time window of 120 hours before continuation is eligible', async () => {
    const root = mkdtempSync(join(tmpdir(), 'phase6-model-cost-routing-window-'));
    roots.push(root);
    const memoryRoot = join(root, '.collab', 'memory');
    mkdirSync(memoryRoot, { recursive: true });
    const dbPath = join(memoryRoot, 'session.db');
    const store = createSqliteModelCostSessionStore({ dbPath });
    await appendActivationDecision(dbPath, { createdAt: '2026-08-05T09:00:00.000Z' });
    const coordinator = new Phase6ModelCostRoutingCoordinator(store);
    const prepared = await coordinator.prepare(execution());
    if (prepared.status !== 'dispatch') throw new Error('expected initial canary dispatch');
    await coordinator.completeAttempt(
      prepared.token,
      quarterCost(evidence({ returnedModelId: 'gpt-5.6-terra' })),
    );
    const canonical = await store.readPhase('phase-6');
    const activation = canonical.records.find(
      entry => entry.record.recordId === 'decision:phase6:activation-approved',
    );
    const usage = canonical.records.find(entry => entry.record.kind === 'model_usage_observation');
    if (!activation || !usage) throw new Error('expected canonical activation and usage');
    const hundredSamples = {
      phaseRef: 'phase-6',
      records: [
        activation,
        ...Array.from({ length: 100 }, (_, index) => ({
          offset: index + 2,
          record: {
            ...usage.record,
            recordId: `${usage.record.recordId}:sample:${index}`,
            correlationId: `${usage.record.correlationId}:sample:${index}`,
          },
        })),
      ],
    };
    expect(phase6ContinuationState(hundredSamples, '2026-08-10T08:59:59.999Z')).toMatchObject({
      samples: 100,
      continuationEligible: false,
    });
    expect(phase6ContinuationState(hundredSamples, '2026-08-10T09:00:00.000Z')).toMatchObject({
      samples: 100,
      elapsedHours: 120,
      continuationEligible: true,
    });
    store.close();
  });

  it('atomically disables new admissions while allowing a pinned attempt to finish and retaining history', async () => {
    const { store, coordinator } = await fixture();
    const pinned = await coordinator.prepare(execution());
    if (pinned.status !== 'dispatch') throw new Error('expected dispatch');
    await coordinator.rollback({
      context: persistence(),
      requestedModelId: pinned.token.requestedModelId,
      observedAt: '2026-08-10T09:01:00.000Z',
      reasonRef: 'operator:rollback',
    });
    expect(coordinator.isRollbackActive('phase-6')).toBe(true);
    expect(
      await coordinator.completeAttempt(
        pinned.token,
        evidence({ returnedModelId: 'gpt-5.6-terra' }),
      ),
    ).toMatchObject({ action: 'complete' });
    const later = await coordinator.prepare(
      execution({ attemptRef: 'attempt-2', attemptNumber: 2 }),
    );
    expect(later).toMatchObject({
      status: 'legacy',
      admission: { reason: 'ROLLOUT_OFF' },
    });
    const snapshot = await store.read('session-1');
    expect(snapshot.records.some(entry => entry.record.recordId.endsWith('|rollback'))).toBe(true);
    expect(snapshot.records.some(entry => entry.record.recordId.endsWith('|fallback'))).toBe(true);
    store.close();
  });

  it('runs through production composition and restores the legacy selector after rollback', async () => {
    const { store, coordinator, root } = await fixture();
    vi.stubEnv('COLLAB_MODEL_COST_ROUTING_ROLLOUT_V1', 'communication');
    const resolverModels: string[] = [];
    const invokedSelections: AgentRuntimeDriverExecutionInput['selection'][] = [];
    const providerResponse = {
      usage: new Usage({
        inputTokens: 1_000,
        outputTokens: 0,
        totalTokens: 1_000,
        inputTokensDetails: { cached_tokens: 0 },
        outputTokensDetails: { reasoning_tokens: 0 },
      }),
      output: [],
      responseId: 'response-phase6-composition',
      providerData: {
        id: 'response-phase6-composition',
        model: 'gpt-5.6-terra',
        service_tier: 'default',
        usage: {
          input_tokens: 1_000,
          input_tokens_details: { cached_tokens: 0 },
          output_tokens: 0,
          output_tokens_details: { reasoning_tokens: 0 },
        },
      },
    };
    vi.spyOn(Runner.prototype, 'run').mockResolvedValue({
      rawResponses: [providerResponse],
      finalOutput: Promise.resolve('byte-compatible-result'),
      async *[Symbol.asyncIterator]() {
        yield {
          type: 'raw_model_stream_event',
          data: { type: 'response.output_text.delta', delta: 'partial' },
        };
        yield {
          type: 'raw_model_stream_event',
          data: { type: 'response.completed', response: providerResponse.providerData },
        };
      },
    } as never);
    const policyDriver = new OpenAIAgentsRuntimeDriver({
      providerHostAttestation: {
        attestCli: vi.fn(),
        attestOpenAIAgents: () => providerHostReady('openai_agents_sdk'),
        attestStrandsAgents: () => providerHostReady('strands_agents_sdk'),
      } as never,
    });
    const composition = runtimeExecutionPreparationUseCases({
      runtimeModelAdapterCollaborators: {
        shadowModelCostSelection: { conduct: value => createShadowUseCase().conduct(value) },
        agentRuntimeDriverFactoryDependencies: {
          modelResolver: {
            resolve(value) {
              const model = value.preferredModel ?? 'legacy-model';
              resolverModels.push(model);
              return {
                ok: true as const,
                config: {
                  providerId: value.preferredProviderId ?? 'legacy-provider',
                  providerKind: 'openai' as const,
                  model,
                  connection: { method: 'apiKey' as const, apiKey: 'test-key' },
                },
              };
            },
          },
          executionSelector: {
            select: ({ config, reasoningEffort }) => ({
              surface: 'openai_agents_sdk' as const,
              framework: 'openai_agents' as const,
              modelProviderId: config.providerId,
              model: config.model,
              ...(reasoningEffort === undefined ? {} : { reasoningEffort }),
              fallbackSurfaces: [],
              reason: config.model === 'legacy-model' ? 'legacy selection' : 'Phase 6 policy',
            }),
          },
          driverBuilder: {
            build: ({ selection }) => {
              const selectedDriver =
                selection.model === 'gpt-5.6-terra'
                  ? policyDriver
                  : {
                      surface: 'openai_agents_sdk' as const,
                      capabilities: policyDriver.capabilities,
                      async *stream() {},
                      async run(runInput: AgentRuntimeDriverExecutionInput) {
                        invokedSelections.push(runInput.selection);
                        return {
                          runId: runInput.runId,
                          surface: 'openai_agents_sdk' as const,
                          output: {
                            kind: 'text' as const,
                            content: 'byte-compatible-result',
                          },
                          events: [],
                        };
                      },
                    };
              return {
                ok: true as const,
                driver:
                  selection.model === 'gpt-5.6-terra'
                    ? {
                        surface: policyDriver.surface,
                        capabilities: policyDriver.capabilities,
                        stream: input => {
                          invokedSelections.push(input.selection);
                          return policyDriver.stream(input);
                        },
                        run: input => {
                          invokedSelections.push(input.selection);
                          return policyDriver.run(input);
                        },
                      }
                    : selectedDriver,
              };
            },
          },
        },
      },
    });
    const session = composition.openRuntimeRouteSession.open();
    composition.prepareRuntimeExecution.conduct({
      id: 'phase6-composition',
      requestRefId: 'request-phase6-composition',
      runId: 'run-1',
      manifestId: 'manifest-phase6-composition',
      route: 'model_response',
      content: 'bind full execution',
      workspacePath: root,
      workAreaIds: [],
      boundFlowIds: [],
      primaryFlowId: 'primary',
      agentSource: 'dynamic-fallback',
      toolPolicy: {},
      runtimeRouteSession: session,
    });
    const policyCreation = composition.runtimeModelAdapters.createAgentRuntimeDriver({
      providers: [],
      credentials: [],
      runtimeRouteSession: session,
    });
    expect(policyCreation).toMatchObject({
      ok: true,
      selection: { model: 'legacy-model' },
    });
    if (!policyCreation.ok) throw new Error('expected policy driver');
    const assemblyPlan = createContextAssemblyPlan({
      id: 'assembly-phase6-composition',
      requestRefId: 'request-phase6-composition',
      route: 'model_response',
      content: 'bounded communication',
      workAreaIds: [],
      boundFlowIds: [],
      primaryFlowId: 'primary',
      contextRefs: [],
      toolPolicy: {},
    });
    const runInput: AgentRuntimeDriverExecutionInput = {
      runId: 'run-1',
      requestRefId: 'request-phase6-composition',
      route: 'model_response',
      instruction: 'bounded communication',
      history: [{ role: 'user', content: 'bounded communication' }],
      manifest: createChatRuntimeManifestSnapshot({
        id: 'manifest-phase6-composition',
        runId: 'run-1',
        providerId: 'legacy-provider',
        model: 'legacy-model',
        workspacePath: root,
        toolPolicy: {},
        contextRefs: [],
        assembly: contextAssemblyManifestProjection(assemblyPlan),
      }),
      assemblyPlan,
      toolPolicy: {},
      outputContract: { kind: 'text' },
      selection: policyCreation.selection,
      runtimeRouteSession: session,
    };
    await expect(policyCreation.driver.run(runInput)).resolves.toMatchObject({
      output: { content: 'byte-compatible-result' },
    });

    await expect(
      policyCreation.driver.run({
        ...runInput,
        runId: 'run-high-risk',
        requestRefId: 'request-high-risk',
        route: 'workspace_edit_plan',
      }),
    ).resolves.toMatchObject({ output: { content: 'byte-compatible-result' } });

    await coordinator.rollback({
      context: persistence({ attemptRef: 'rollback-trigger', attemptNumber: 2 }),
      requestedModelId: 'gpt-5.6-terra',
      observedAt: '2026-08-10T09:02:00.000Z',
      reasonRef: 'operator:rollback',
    });
    const legacyCreation = composition.runtimeModelAdapters.createAgentRuntimeDriver({
      providers: [],
      credentials: [],
      runtimeRouteSession: session,
    });
    expect(legacyCreation).toMatchObject({ ok: true });
    if (!legacyCreation.ok) throw new Error('expected legacy driver');
    await expect(legacyCreation.driver.run(runInput)).resolves.toMatchObject({
      output: { content: 'byte-compatible-result' },
    });
    expect(resolverModels).toEqual([
      'legacy-model',
      'gpt-5.6-terra',
      'legacy-model',
      'gpt-5.6-terra',
    ]);
    expect(invokedSelections).toEqual([
      expect.objectContaining({
        surface: 'openai_agents_sdk',
        modelProviderId: 'openai',
        model: 'gpt-5.6-terra',
        reasoningEffort: 'medium',
      }),
      policyCreation.selection,
      policyCreation.selection,
    ]);
    expect(
      (await store.readPhase('phase-6')).records.some(
        entry =>
          entry.record.kind === 'model_cost_outcome' &&
          entry.record.facts.evidenceRefs.includes('eligibility:HIGH_RISK'),
      ),
    ).toBe(true);
    composition.closeRuntimeRouteSession.close(session);
    store.close();
  });

  it.each([undefined, 'off', 'malformed-value', 'communication'])(
    'keeps the exact legacy composition path for rollout value %s',
    rolloutValue => {
      if (rolloutValue === undefined) vi.stubEnv('COLLAB_MODEL_COST_ROUTING_ROLLOUT_V1', undefined);
      else vi.stubEnv('COLLAB_MODEL_COST_ROUTING_ROLLOUT_V1', rolloutValue);
      const resolvedModels: string[] = [];
      const composition = runtimeExecutionPreparationUseCases({
        runtimeModelAdapterCollaborators: {
          agentRuntimeDriverFactoryDependencies: {
            modelResolver: {
              resolve(value) {
                const model = value.preferredModel ?? 'legacy-model';
                resolvedModels.push(model);
                return {
                  ok: true as const,
                  config: {
                    providerId: 'legacy-provider',
                    providerKind: 'openai' as const,
                    model,
                    connection: { method: 'apiKey' as const, apiKey: 'test-key' },
                  },
                };
              },
            },
            executionSelector: {
              select: ({ config }) => ({
                surface: 'local_cli' as const,
                modelProviderId: config.providerId,
                model: config.model,
                fallbackSurfaces: [],
                reason: 'legacy selection',
              }),
            },
            driverBuilder: {
              build: () => ({
                ok: true as const,
                driver: {
                  surface: 'local_cli' as const,
                  capabilities: {
                    nativeHandoff: false,
                    nativeMcp: false,
                    nativeGuardrails: false,
                    dynamicWorkflow: false,
                    structuredOutput: true,
                    streaming: false,
                  },
                  async *stream() {},
                  async run(input) {
                    return {
                      runId: input.runId,
                      surface: 'local_cli' as const,
                      output: { kind: 'text' as const, content: 'legacy' },
                      events: [],
                    };
                  },
                },
              }),
            },
          },
        },
      });
      const session = composition.openRuntimeRouteSession.open();
      composition.prepareRuntimeExecution.conduct({
        id: 'legacy-composition',
        requestRefId: 'legacy-request',
        runId: 'legacy-run',
        manifestId: 'legacy-manifest',
        route: 'model_response',
        content: 'legacy',
        workAreaIds: [],
        boundFlowIds: [],
        primaryFlowId: 'primary',
        agentSource: 'dynamic-fallback',
        toolPolicy: {},
        runtimeRouteSession: session,
      });
      expect(
        composition.runtimeModelAdapters.createAgentRuntimeDriver({
          providers: [],
          credentials: [],
          runtimeRouteSession: session,
        }),
      ).toMatchObject({ ok: true, selection: { model: 'legacy-model' } });
      expect(resolvedModels).toEqual(['legacy-model']);
      composition.closeRuntimeRouteSession.close(session);
    },
  );
});

async function fixture() {
  const root = mkdtempSync(join(tmpdir(), 'phase6-model-cost-routing-'));
  roots.push(root);
  const memoryRoot = join(root, '.collab', 'memory');
  mkdirSync(memoryRoot, { recursive: true });
  const dbPath = join(memoryRoot, 'session.db');
  const store = createSqliteModelCostSessionStore({ dbPath });
  await appendActivationDecision(dbPath);
  return { root, store, coordinator: new Phase6ModelCostRoutingCoordinator(store) };
}

function persistence(
  overrides: Partial<Phase6CanaryPersistenceContext> = {},
): Phase6CanaryPersistenceContext {
  const attemptRef = overrides.attemptRef ?? 'attempt-1';
  return {
    sessionId: 'session-1',
    sliceRef: 'phase-6:communication',
    runId: 'run-1',
    assignmentId: 'assignment-1',
    phaseRef: 'phase-6',
    correlationId: `correlation:${attemptRef}`,
    attemptRef,
    attemptNumber: 1,
    contractRevision: 'model-execution-cost-policy/v1',
    catalogRevision: 'catalog/v1',
    pricingRevision: 'pricing/v1',
    projectionRevision: 6,
    ...overrides,
  };
}

function execution(
  contextOverrides: Partial<Phase6CanaryPersistenceContext> = {},
): Phase6CanaryExecutionInput {
  const shadowInput = input();
  const shadowResult = createShadowUseCase().conduct(shadowInput);
  return {
    admissionInput: {
      rolloutValue: 'communication',
      cohort: 'communication',
      risk: 'low',
      activationRef: 'decision:phase6:activation-approved',
      estimatedCallCostMicrousd: 20_000,
      actualAssignmentCostMicrousd: 0,
      actualPhaseCostMicrousd: 0,
      priorAttemptFingerprints: [],
      automaticEscalations: 0,
      persistence: persistence(contextOverrides),
    },
    shadowInput,
    shadowResult,
    effectiveSelection: {
      surface: 'openai_agents_sdk',
      framework: 'openai_agents',
      modelProviderId: 'openai',
      model: 'gpt-5.6-terra',
      reasoningEffort: 'medium',
      fallbackSurfaces: [],
      reason: 'Phase 6 policy',
    },
    routedByPolicy: true,
  };
}

function createShadowUseCase(): ShadowModelCostSelectionUseCase {
  return new ShadowModelCostSelectionUseCase({
    catalog: {
      readSnapshot: () => ({
        schemaVersion: 1,
        catalogVersion: 1,
        catalogRef: 'catalog/v1',
        observedAt,
        sourceRefs: ['source:pricing'],
        candidates: [candidate('gpt-5.6-terra', 'balanced'), candidate('gpt-5.6-sol', 'frontier')],
        authorityEffect: 'none',
      }),
    },
    clock: { now: () => new Date(observedAt) },
    observer: { observe() {} },
  });
}

function input(): ShadowModelCostSelectionInput {
  return {
    decisionRef: 'decision:phase6:1',
    observationRef: 'observation:phase6:1',
    escalationPolicyRef: 'escalation:phase6:1',
    workload: {
      workloadRef: 'workload:phase6:1',
      sliceRef: 'phase-6:communication',
      assignmentRef: 'assignment-1',
      taskClass: 'communication',
      outputContractRef: 'contract:text',
      riskClass: 'low',
      uncertaintyClass: 'low',
      reversibility: 'reversible',
      expectedInputTokens: 1_000,
      expectedCachedInputTokens: 0,
      expectedCacheWriteTokens: 0,
      expectedOutputTokens: 0,
      contextClass: 'short',
      latencyClass: 'normal',
      endpointRequirements: ['responses'],
      toolRequirements: [],
      modalityRequirements: ['text'],
      structuredOutputRequirements: [],
      requestShapeRequirements: [],
      acceptanceRequirements: [],
      requiresStateReuse: false,
      deferredExecutionAllowed: false,
      validationStrength: 'deterministic',
      priorAttemptFingerprintRefs: [],
      evidenceRefs: ['decision:phase6:activation-approved'],
    },
    roleBounds: {
      roleRef: 'role:communication',
      allowedQualityClasses: ['balanced'],
      allowedReasoningEfforts: ['medium'],
      allowedServiceClasses: ['standard'],
    },
    envelope: {
      envelopeRef: 'envelope:phase6',
      currency: 'USD',
      maxEstimatedCostPerCall: 0.02,
      maxActualCostPerAssignment: 0.04,
      maxActualCostPerPhase: 5,
      maxAttempts: 2,
      maxAutomaticEscalations: 1,
      allowedQualityClasses: ['balanced'],
      allowedReasoningEfforts: ['medium'],
      allowedServiceClasses: ['standard'],
      warningThresholdRatio: 0.75,
      budgetOwner: 'judangs',
    },
  };
}

function candidate(modelId: string, qualityClass: 'balanced' | 'frontier') {
  return {
    candidateRef: `candidate:${modelId}`,
    providerId: 'openai',
    modelId,
    qualityClass,
    supportedReasoningEfforts: ['medium'] as const,
    serviceClasses: ['standard'] as const,
    endpoints: ['responses'],
    toolCapabilities: [],
    modalityCapabilities: ['text'],
    structuredOutputCapabilities: [],
    requestShapeCapabilities: [],
    acceptanceCapabilities: [],
    supportsStateReuse: false,
    supportsDeferredExecution: false,
    contextWindowTokens: 200_000,
    maxOutputTokens: 100_000,
    pricingSnapshotRef: 'pricing/v1',
    rateCard: {
      short: {
        inputPerMillionTokens: 20,
        cachedInputPerMillionTokens: 20,
        cacheWritePerMillionTokens: 20,
        outputPerMillionTokens: 20,
      },
    },
    requiredValidationCost: 0,
    allowedRetryCost: 0,
  };
}

function evidence(
  overrides: Partial<Phase6AttemptEvidence['normalizedUsage']> &
    Partial<Omit<Phase6AttemptEvidence, 'normalizedUsage'>> = {},
): Phase6AttemptEvidence {
  const {
    observedAt: evidenceObservedAt,
    normalizedUsage,
    ...rest
  } = overrides as Partial<Phase6AttemptEvidence>;
  return {
    observedAt: evidenceObservedAt ?? '2026-08-10T09:00:01.000Z',
    normalizedUsage: {
      requestedModelId: 'gpt-5.6-terra',
      usage: {
        inputTokens: 1_000,
        cachedInputTokens: 0,
        cacheWriteTokens: 0,
        outputTokens: 0,
        toolCost: 0,
        containerCost: 0,
        otherMeteredCost: 0,
        classificationHint: 'exact',
      },
      latencyMs: 10,
      unknownFields: [],
      ...normalizedUsage,
      ...('returnedModelId' in overrides ? { returnedModelId: overrides.returnedModelId } : {}),
    },
    outputContractPassed: true,
    validationPassed: true,
    ...rest,
  };
}

function quarterCost(value: Phase6AttemptEvidence): Phase6AttemptEvidence {
  return {
    ...value,
    normalizedUsage: {
      ...value.normalizedUsage,
      usage: {
        ...value.normalizedUsage.usage,
        inputTokens: 250,
      },
    },
  };
}

async function appendActivationDecision(
  dbPath: string,
  overrides: Partial<{
    readonly sessionId: string;
    readonly assignmentId: string | null;
    readonly kind: string;
    readonly authority: 'agent' | 'validator' | 'orchestrator' | 'human';
    readonly outcome: 'deferred' | 'accepted' | 'narrowed' | 'rejected';
    readonly evidenceRefs: readonly string[];
    readonly createdAt: string;
  }> = {},
): Promise<void> {
  await createSqliteSessionStore({ dbPath }).appendDecision({
    decisionId: 'decision:phase6:activation-approved',
    sessionId: overrides.sessionId ?? 'issue42-model-cost-routing-20260810',
    ...(overrides.assignmentId === undefined
      ? {}
      : { assignmentId: overrides.assignmentId ?? undefined }),
    kind: overrides.kind ?? 'phase_activation_approval/v1',
    authority: overrides.authority ?? 'human',
    outcome: overrides.outcome ?? 'accepted',
    rationale: 'bounded test approval',
    evidenceRefs: overrides.evidenceRefs ?? activationEvidenceRefs,
    createdAt: overrides.createdAt ?? observedAt,
  });
}

function phaseUsageRecord(sessionId: string, actualCostMicrousd: number) {
  return {
    recordId: `usage:${sessionId}`,
    sessionId,
    sliceRef: `slice:${sessionId}`,
    runId: `run:${sessionId}`,
    assignmentId: `assignment:${sessionId}`,
    phaseRef: 'phase-6',
    scopeKind: 'assignment' as const,
    scopeRef: `assignment:${sessionId}`,
    correlationId: `correlation:${sessionId}`,
    contractRevision: 'model-execution-cost-policy/v1',
    catalogRevision: 'catalog/v1',
    pricingRevision: 'pricing/v1',
    projectionRevision: 6,
    createdAt: '2026-08-10T08:59:00.000Z',
    kind: 'model_usage_observation' as const,
    classification: 'exact' as const,
    partial: false,
    actualCostMicrousd,
    facts: {
      attemptRef: `attempt:${sessionId}`,
      requestedModelId: 'gpt-5.6-terra',
      returnedModelId: 'gpt-5.6-terra',
      inputTokens: 1,
      cachedInputTokens: 0,
      cacheWriteTokens: 0,
      outputTokens: 0,
      outputContractPassed: true,
      validationPassed: true,
      unknownFields: [],
    },
  };
}
