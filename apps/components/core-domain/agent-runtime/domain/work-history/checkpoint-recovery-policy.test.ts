import { describe, expect, it } from 'vitest';
import { CheckpointRecoveryPolicy } from './checkpoint-recovery-policy.js';
import type { WorkCheckpointSnapshot } from './work-checkpoint.js';

const digest = (character: string): string => character.repeat(64);

function checkpoint(): WorkCheckpointSnapshot {
  return {
    checkpointId: 'checkpoint-1',
    checkpointKind: 'validation',
    sessionRef: 'session-1',
    sliceRef: 'slice-1',
    runRef: 'run-1',
    recoveryEpoch: 1,
    canonicalEventOffset: 12,
    sessionSequence: 8,
    sessionRevision: 4,
    projectionRevision: 4,
    stateDigest: digest('a'),
    resourceSnapshots: [],
    validationRefs: ['validation:focused'],
    decisionRefs: [],
    externalEffectRefs: [],
    continuationRef: 'continuation:1',
    createdAt: '2026-08-10T00:00:00.000Z',
    createdBy: 'agent:coordinator',
  };
}

function current() {
  return {
    sessionRef: 'session-1',
    sessionRevision: 5,
    recoveryEpoch: 1,
    canonicalEventOffset: 14,
    projectionCanonicalEventOffset: 14,
    projectionRevision: 5,
    projectionCursorRef: 'projection:generation-5',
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
    externalEffects: [],
  };
}

describe('CheckpointRecoveryPolicy', () => {
  it('selects a non-destructive resume when no resource drift exists', () => {
    const plan = CheckpointRecoveryPolicy.plan({
      requestId: 'request-1',
      checkpoint: checkpoint(),
      current: current(),
      preserveCurrent: false,
    }).toSnapshot();

    expect(plan).toMatchObject({
      mode: 'resume',
      decision: 'ready',
      requiresSafetyCheckpoint: true,
      nextRecoveryEpoch: 2,
      invalidatedValidationRefs: ['validation:focused'],
    });
  });

  it('requires approval before restoring digest-bound owned resources', () => {
    const plan = CheckpointRecoveryPolicy.plan({
      requestId: 'request-2',
      checkpoint: {
        ...checkpoint(),
        resourceSnapshots: [
          {
            resourceRef: 'source:alpha',
            ownershipClaimRef: 'claim:alpha',
            contentDigest: digest('d'),
            artifactRef: 'object:alpha',
            recovery: 'restorable',
          },
        ],
      },
      current: {
        ...current(),
        checkpointArtifacts: [
          {
            resourceRef: 'source:alpha',
            artifactRef: 'object:alpha',
            expectedDigest: digest('d'),
            actualDigest: digest('d'),
            state: 'available' as const,
          },
        ],
        resourceDrift: [
          {
            resourceRef: 'source:alpha',
            change: 'changed',
            ownership: 'owned',
            currentDigest: digest('c'),
            restorable: true,
          },
        ],
      },
      preserveCurrent: false,
    }).toSnapshot();

    expect(plan).toMatchObject({
      mode: 'restore_owned_paths',
      decision: 'approval_required',
      requiresSafetyCheckpoint: true,
      restoreResourceRefs: ['source:alpha'],
      approvalReasons: ['tracked_or_untracked_source_restore'],
    });
    expect(plan.operations).toContainEqual(
      expect.objectContaining({
        kind: 'restore_resource',
        targetRef: 'source:alpha',
        requiresApproval: true,
      }),
    );
  });

  it('preserves unrelated drift by selecting a checkpoint fork', () => {
    const plan = CheckpointRecoveryPolicy.plan({
      requestId: 'request-3',
      checkpoint: checkpoint(),
      current: {
        ...current(),
        projectionState: 'stale',
        resourceDrift: [
          {
            resourceRef: 'source:unrelated',
            change: 'added',
            ownership: 'unowned',
            restorable: false,
          },
        ],
      },
      preserveCurrent: true,
    }).toSnapshot();

    expect(plan).toMatchObject({
      mode: 'fork_from_checkpoint',
      decision: 'blocked',
      blockerReasons: ['projection_not_fresh'],
      preservedResourceRefs: ['source:unrelated'],
    });
    expect(plan.operations.map(operation => operation.kind)).toContain('rebuild_projection');
  });

  it('blocks recovery when an external effect has no compensator', () => {
    const plan = CheckpointRecoveryPolicy.plan({
      requestId: 'request-4',
      checkpoint: checkpoint(),
      current: {
        ...current(),
        externalEffects: [
          {
            effectRef: 'deployment:production',
            reversible: false,
          },
        ],
      },
      preserveCurrent: false,
    }).toSnapshot();

    expect(plan).toMatchObject({
      decision: 'blocked',
      blockerReasons: ['external_effect_not_compensable'],
      externalEffectRefs: ['deployment:production'],
    });
  });

  it('blocks restore when the checkpoint retained only a non-restorable reference', () => {
    const plan = CheckpointRecoveryPolicy.plan({
      requestId: 'request-reference-only',
      checkpoint: {
        ...checkpoint(),
        resourceSnapshots: [
          {
            resourceRef: 'source:alpha',
            ownershipClaimRef: 'claim:alpha',
            contentDigest: digest('d'),
            recovery: 'reference_only',
          },
        ],
      },
      current: {
        ...current(),
        resourceDrift: [
          {
            resourceRef: 'source:alpha',
            change: 'changed',
            ownership: 'owned',
            currentDigest: digest('e'),
            restorable: true,
          },
        ],
      },
      preserveCurrent: false,
    }).toSnapshot();

    expect(plan).toMatchObject({
      mode: 'restore_owned_paths',
      decision: 'blocked',
      blockerReasons: ['checkpoint_resource_not_restorable'],
    });
  });

  it('returns mutation-isolated plan collections', () => {
    const plan = CheckpointRecoveryPolicy.plan({
      requestId: 'request-5',
      checkpoint: checkpoint(),
      current: current(),
      preserveCurrent: false,
    });
    const snapshot = plan.toSnapshot();
    (snapshot.operations as unknown as Array<{ targetRef: string }>)[0]!.targetRef = 'mutated';
    expect(plan.toSnapshot().operations[0]?.targetRef).toBe('session-1');
  });
});
