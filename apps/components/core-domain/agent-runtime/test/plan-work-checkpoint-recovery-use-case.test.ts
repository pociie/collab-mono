import { describe, expect, it, vi } from 'vitest';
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

describe('PlanWorkCheckpointRecoveryUseCase', () => {
  it('coordinates checkpoint and current-state readers without concrete adapters', async () => {
    const getCheckpoint = vi
      .fn<WorkCheckpointReader['getCheckpoint']>()
      .mockResolvedValue(checkpoint);
    const inspectRecoveryState = vi
      .fn<WorkspaceRecoveryStateReader['inspectRecoveryState']>()
      .mockResolvedValue({
        sessionRef: 'session-1',
        recoveryEpoch: 0,
        canonicalEventOffset: 6,
        projectionRevision: 2,
        projectionState: 'fresh',
        stateDigest: digest('b'),
        resourceDrift: [],
        externalEffects: [],
      });
    const useCase = new PlanWorkCheckpointRecoveryUseCase(
      { getCheckpoint },
      { inspectRecoveryState },
    );

    await expect(
      useCase.plan({
        requestId: 'request-1',
        sessionRef: 'session-1',
        checkpointRef: 'checkpoint-1',
      }),
    ).resolves.toMatchObject({ mode: 'resume', decision: 'ready' });
    expect(getCheckpoint).toHaveBeenCalledWith('session-1', 'checkpoint-1');
    expect(inspectRecoveryState).toHaveBeenCalledWith('session-1');
  });

  it('fails explicitly when the selected checkpoint does not exist', async () => {
    const inspectRecoveryState = vi.fn().mockResolvedValue({
      sessionRef: 'session-1',
      recoveryEpoch: 0,
      canonicalEventOffset: 0,
      projectionRevision: 0,
      projectionState: 'fresh',
      stateDigest: digest('c'),
      resourceDrift: [],
      externalEffects: [],
    });
    const useCase = new PlanWorkCheckpointRecoveryUseCase(
      { getCheckpoint: vi.fn().mockResolvedValue(null) },
      { inspectRecoveryState },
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
