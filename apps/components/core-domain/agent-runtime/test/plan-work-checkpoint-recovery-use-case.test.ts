import { describe, expect, it, vi } from 'vitest';
import { Sha256RecoveryPlanningIdentityProvider } from '../adapters/outbound/recovery-planning/sha256-recovery-planning-identity-provider.js';
import type { WorkCheckpointReader } from '../application/ports/outbound/work-checkpoint-reader.js';
import type { WorkspaceRecoveryStateReader } from '../application/ports/outbound/workspace-recovery-state-reader.js';
import {
  PlanWorkCheckpointRecoveryUseCase,
  WorkCheckpointNotFoundError,
} from '../application/use-cases/plan-work-checkpoint-recovery-use-case.js';

const digest = (character: string): string => character.repeat(64);

const checkpoint = {
  checkpointId: 'checkpoint-1',
  checkpointKind: 'validation' as const,
  sessionRef: 'session-1',
  sliceRef: 'slice-1',
  runRef: 'run-1',
  recoveryEpoch: 0,
  canonicalEventOffset: 5,
  sessionSequence: 4,
  sessionRevision: 2,
  projectionRevision: 2,
  stateDigest: digest('a'),
  resourceSnapshots: [],
  validationRefs: ['validation:1'],
  decisionRefs: [],
  externalEffectRefs: [],
  continuationRef: 'continuation:1',
  createdAt: '2026-08-10T00:00:00.000Z',
  createdBy: 'agent:coordinator',
};

function currentState() {
  return {
    sessionRef: 'session-1',
    sessionRevision: 2,
    recoveryEpoch: 0,
    canonicalEventOffset: 6,
    projectionCanonicalEventOffset: 6,
    projectionRevision: 2,
    projectionCursorRef: 'projection:generation-2',
    projectionState: 'fresh' as const,
    stateDigest: digest('b'),
    workspaceIdentityRef: 'workspace:1',
    inspectedAt: '2026-08-10T00:00:00.000Z',
    planExpiresAt: '2026-08-10T01:00:00.000Z',
    claimSetDigest: digest('c'),
    externalEffectSetDigest: digest('d'),
    authorityDecision: {
      decisionRef: 'decision:approved',
      scopeRef: 'scope:recovery',
      outcome: 'approved' as const,
    },
    sourceInspectionState: 'ready' as const,
    resourceDrift: [],
    checkpointArtifacts: [],
    externalEffects: [],
  };
}

function checkpointReader(value: typeof checkpoint | null = checkpoint): WorkCheckpointReader {
  return {
    listCheckpoints: vi.fn().mockResolvedValue(value ? [value] : []),
    getCheckpoint: vi.fn().mockResolvedValue(value),
  };
}

describe('PlanWorkCheckpointRecoveryUseCase', () => {
  it('lists and inspects validated checkpoints without reading workspace state', async () => {
    const inspectRecoveryState = vi.fn<WorkspaceRecoveryStateReader['inspectRecoveryState']>();
    const useCase = new PlanWorkCheckpointRecoveryUseCase(
      checkpointReader(),
      { inspectRecoveryState },
      new Sha256RecoveryPlanningIdentityProvider(),
    );

    await expect(useCase.listCheckpoints({ sessionRef: 'session-1' })).resolves.toEqual([
      {
        checkpointRef: 'checkpoint-1',
        checkpointKind: 'validation',
        recoveryEpoch: 0,
        canonicalEventOffset: 5,
        createdAt: '2026-08-10T00:00:00.000Z',
        createdBy: 'agent:coordinator',
      },
    ]);
    await expect(
      useCase.inspectCheckpoint({ sessionRef: 'session-1', checkpointRef: 'checkpoint-1' }),
    ).resolves.toEqual(checkpoint);
    expect(inspectRecoveryState).not.toHaveBeenCalled();
  });

  it('coordinates injected readers and returns a stable material-bound plan identity', async () => {
    const checkpoints = checkpointReader();
    const inspectRecoveryState = vi
      .fn<WorkspaceRecoveryStateReader['inspectRecoveryState']>()
      .mockResolvedValue(currentState());
    const useCase = new PlanWorkCheckpointRecoveryUseCase(
      checkpoints,
      { inspectRecoveryState },
      new Sha256RecoveryPlanningIdentityProvider(),
    );
    const request = {
      requestId: 'request-1',
      sessionRef: 'session-1',
      checkpointRef: 'checkpoint-1',
    };

    const first = await useCase.plan(request);
    const replay = await useCase.plan(request);

    expect(first).toMatchObject({
      planId: expect.stringMatching(/^recovery-plan:[a-f0-9]{64}$/),
      requestDigest: expect.stringMatching(/^[a-f0-9]{64}$/),
      mode: 'resume',
      decision: 'ready',
      inspectedCanonicalEventOffset: 6,
    });
    expect(replay).toEqual(first);
    expect(inspectRecoveryState).toHaveBeenCalledWith({
      sessionRef: 'session-1',
      checkpoint,
    });
  });

  it('fails explicitly before workspace inspection when the checkpoint does not exist', async () => {
    const inspectRecoveryState = vi.fn<WorkspaceRecoveryStateReader['inspectRecoveryState']>();
    const useCase = new PlanWorkCheckpointRecoveryUseCase(
      checkpointReader(null),
      { inspectRecoveryState },
      new Sha256RecoveryPlanningIdentityProvider(),
    );

    await expect(
      useCase.plan({
        requestId: 'request-2',
        sessionRef: 'session-1',
        checkpointRef: 'missing',
      }),
    ).rejects.toBeInstanceOf(WorkCheckpointNotFoundError);
    expect(inspectRecoveryState).not.toHaveBeenCalled();
  });
});
