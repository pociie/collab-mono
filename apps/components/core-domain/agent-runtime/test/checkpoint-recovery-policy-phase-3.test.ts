import { describe, expect, it } from 'vitest';
import { CheckpointRecoveryPolicy } from '../domain/work-history/checkpoint-recovery-policy.js';
import type { WorkCheckpointSnapshot } from '../domain/work-history/work-checkpoint.js';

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
    resourceSnapshots: [
      {
        resourceRef: 'binary.dat',
        ownershipClaimRef: 'claim:binary',
        contentDigest: digest('b'),
        artifactRef: 'objects/binary',
        recovery: 'restorable',
      },
      {
        resourceRef: 'deleted.txt',
        ownershipClaimRef: 'claim:deleted',
        contentDigest: digest('c'),
        artifactRef: 'objects/deleted',
        recovery: 'restorable',
      },
      {
        resourceRef: 'text.txt',
        ownershipClaimRef: 'claim:text',
        contentDigest: digest('d'),
        artifactRef: 'objects/text',
        recovery: 'restorable',
      },
    ],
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
    sessionRevision: 9,
    recoveryEpoch: 1,
    canonicalEventOffset: 14,
    projectionCanonicalEventOffset: 14,
    projectionRevision: 9,
    projectionCursorRef: 'projection:generation-9',
    projectionState: 'fresh' as const,
    stateDigest: digest('e'),
    workspaceIdentityRef: 'workspace:canonical-1',
    inspectedAt: '2026-08-10T00:00:00.000Z',
    planExpiresAt: '2026-08-10T01:00:00.000Z',
    claimSetDigest: digest('6'),
    externalEffectSetDigest: digest('7'),
    authorityDecision: {
      decisionRef: 'decision:recovery-approved',
      scopeRef: 'scope:owned-paths',
      outcome: 'approved' as const,
      expiresAt: '2026-08-10T01:00:00.000Z',
    },
    sourceInspectionState: 'ready' as const,
    resourceDrift: [],
    checkpointArtifacts: checkpoint().resourceSnapshots.map(resource => ({
      resourceRef: resource.resourceRef,
      artifactRef: resource.artifactRef,
      expectedDigest: resource.contentDigest,
      actualDigest: resource.contentDigest,
      state: 'available' as const,
    })),
    externalEffects: [],
  };
}

describe('CheckpointRecoveryPolicy phase 3 dry-run', () => {
  it('emits bounded write/delete operations for owned text, binary, new, and deleted resources', () => {
    const plan = CheckpointRecoveryPolicy.plan({
      planId: 'plan-1',
      requestId: 'request-1',
      requestDigest: digest('f'),
      checkpoint: checkpoint(),
      current: {
        ...current(),
        resourceDrift: [
          {
            resourceRef: 'text.txt',
            change: 'changed',
            ownership: 'owned',
            contentKind: 'text',
            currentDigest: digest('1'),
            restorable: true,
          },
          {
            resourceRef: 'binary.dat',
            change: 'changed',
            ownership: 'owned',
            contentKind: 'binary',
            currentDigest: digest('2'),
            restorable: true,
          },
          {
            resourceRef: 'created.txt',
            change: 'added',
            ownership: 'owned',
            contentKind: 'text',
            currentDigest: digest('3'),
            restorable: true,
          },
          {
            resourceRef: 'deleted.txt',
            change: 'deleted',
            ownership: 'owned',
            contentKind: 'absent',
            restorable: true,
          },
        ],
      },
      preserveCurrent: false,
    }).toSnapshot();

    expect(plan).toMatchObject({
      planId: 'plan-1',
      mode: 'restore_owned_paths',
      decision: 'approval_required',
      requiresSafetyCheckpoint: true,
      restoreResourceRefs: ['binary.dat', 'created.txt', 'deleted.txt', 'text.txt'],
    });
    expect(plan.operations.filter(operation => operation.kind === 'restore_resource')).toEqual([
      expect.objectContaining({
        targetRef: 'binary.dat',
        restoreAction: 'write_checkpoint_content',
        contentKind: 'binary',
      }),
      expect.objectContaining({
        targetRef: 'created.txt',
        restoreAction: 'delete_added_resource',
        contentKind: 'text',
      }),
      expect.objectContaining({
        targetRef: 'deleted.txt',
        restoreAction: 'write_checkpoint_content',
        contentKind: 'absent',
      }),
      expect.objectContaining({
        targetRef: 'text.txt',
        restoreAction: 'write_checkpoint_content',
        contentKind: 'text',
      }),
    ]);
  });

  it('blocks unowned overlap for restore and permits a preserving fork', () => {
    const overlap = {
      resourceRef: 'owned/nested.txt',
      change: 'changed' as const,
      ownership: 'conflicted' as const,
      contentKind: 'text' as const,
      overlapsResourceRef: 'owned',
      restorable: false,
    };
    const restore = CheckpointRecoveryPolicy.plan({
      requestId: 'request-overlap',
      checkpoint: checkpoint(),
      current: { ...current(), resourceDrift: [overlap] },
      preserveCurrent: false,
    }).toSnapshot();
    const fork = CheckpointRecoveryPolicy.plan({
      requestId: 'request-overlap-fork',
      checkpoint: checkpoint(),
      current: { ...current(), resourceDrift: [overlap] },
      preserveCurrent: true,
    }).toSnapshot();

    expect(restore).toMatchObject({
      mode: 'restore_owned_paths',
      decision: 'blocked',
      blockerReasons: ['unowned_overlap'],
    });
    expect(fork).toMatchObject({
      mode: 'fork_from_checkpoint',
      decision: 'ready',
      preservedResourceRefs: ['owned/nested.txt'],
    });
  });

  it('hard-stops stale projection and missing or corrupt checkpoint artifacts', () => {
    const plan = CheckpointRecoveryPolicy.plan({
      requestId: 'request-integrity',
      checkpoint: checkpoint(),
      current: {
        ...current(),
        projectionCanonicalEventOffset: 13,
        projectionState: 'stale',
        checkpointArtifacts: [
          {
            resourceRef: 'binary.dat',
            artifactRef: 'objects/binary',
            expectedDigest: digest('b'),
            state: 'missing',
          },
          {
            resourceRef: 'text.txt',
            artifactRef: 'objects/text',
            expectedDigest: digest('d'),
            actualDigest: digest('9'),
            state: 'corrupt',
          },
        ],
      },
      preserveCurrent: false,
    }).toSnapshot();

    expect(plan.decision).toBe('blocked');
    expect(plan.blockerReasons).toEqual([
      'checkpoint_artifact_corrupt',
      'checkpoint_artifact_missing',
      'projection_not_fresh',
    ]);
    expect(plan.operations).toContainEqual({
      kind: 'rebuild_projection',
      targetRef: 'checkpoint-1',
      requiresApproval: false,
    });
  });

  it('freezes execution freshness and authority facts and requires a safety checkpoint for resume', () => {
    const plan = CheckpointRecoveryPolicy.plan({
      requestId: 'request-resume',
      checkpoint: checkpoint(),
      current: current(),
      preserveCurrent: false,
    }).toSnapshot();

    expect(plan).toMatchObject({
      mode: 'resume',
      decision: 'ready',
      requiresSafetyCheckpoint: true,
      inspectedSessionRevision: 9,
      inspectedCanonicalEventOffset: 14,
      inspectedProjectionRevision: 9,
      inspectedProjectionCursorRef: 'projection:generation-9',
      inspectedWorkspaceIdentityRef: 'workspace:canonical-1',
      inspectedAt: '2026-08-10T00:00:00.000Z',
      planExpiresAt: '2026-08-10T01:00:00.000Z',
      currentClaimSetDigest: digest('6'),
      externalEffectSetDigest: digest('7'),
      authorityDecisionRef: 'decision:recovery-approved',
      authorityScopeRef: 'scope:owned-paths',
      authorityDecision: 'approved',
    });
    expect(plan.freshnessBinding).toContain('workspace:canonical-1');
    const changedWorkspace = CheckpointRecoveryPolicy.plan({
      requestId: 'request-resume',
      checkpoint: checkpoint(),
      current: { ...current(), workspaceIdentityRef: 'workspace:canonical-2' },
      preserveCurrent: false,
    }).toSnapshot();
    expect(changedWorkspace.planId).not.toBe(plan.planId);
    expect(changedWorkspace.freshnessBinding).not.toBe(plan.freshnessBinding);
  });

  it('subtracts effects already present at the checkpoint before blocking or compensating', () => {
    const target = {
      ...checkpoint(),
      externalEffectRefs: ['effect:before-checkpoint'],
    };
    const plan = CheckpointRecoveryPolicy.plan({
      requestId: 'request-effects',
      checkpoint: target,
      current: {
        ...current(),
        externalEffects: [
          { effectRef: 'effect:before-checkpoint', reversible: false },
          {
            effectRef: 'effect:after-checkpoint',
            reversible: true,
            compensatorRef: 'compensator:after',
          },
        ],
      },
      preserveCurrent: false,
    }).toSnapshot();

    expect(plan.blockerReasons).not.toContain('external_effect_not_compensable');
    expect(plan.externalEffectRefs).toEqual(['effect:after-checkpoint']);
    expect(plan.operations).toContainEqual({
      kind: 'compensate_external_effect',
      targetRef: 'effect:after-checkpoint',
      requiresApproval: true,
      compensatorRef: 'compensator:after',
    });
    expect(plan.operations).not.toContainEqual(
      expect.objectContaining({ targetRef: 'effect:before-checkpoint' }),
    );
  });

  it('blocks denied or expired authority without widening the recovery plan', () => {
    const denied = CheckpointRecoveryPolicy.plan({
      requestId: 'request-denied',
      checkpoint: checkpoint(),
      current: {
        ...current(),
        inspectedAt: '2026-08-10T02:00:00.000Z',
        authorityDecision: {
          decisionRef: 'decision:denied',
          scopeRef: 'scope:none',
          outcome: 'denied',
          expiresAt: '2026-08-10T01:00:00.000Z',
        },
      },
      preserveCurrent: false,
    }).toSnapshot();

    expect(denied.decision).toBe('blocked');
    expect(denied.blockerReasons).toEqual(['recovery_authority_denied', 'recovery_plan_expired']);
  });

  it('fails closed when authority, source, or freshness evidence is omitted', () => {
    const incomplete = current();
    const plan = CheckpointRecoveryPolicy.plan({
      requestId: 'request-incomplete-evidence',
      checkpoint: checkpoint(),
      current: {
        sessionRef: incomplete.sessionRef,
        recoveryEpoch: incomplete.recoveryEpoch,
        canonicalEventOffset: incomplete.canonicalEventOffset,
        projectionRevision: incomplete.projectionRevision,
        projectionState: incomplete.projectionState,
        stateDigest: incomplete.stateDigest,
        resourceDrift: [],
        externalEffects: [],
      },
      preserveCurrent: false,
    }).toSnapshot();

    expect(plan.mode).toBe('resume');
    expect(plan.decision).toBe('blocked');
    expect(plan.blockerReasons).toEqual(
      expect.arrayContaining([
        'recovery_authority_unavailable',
        'recovery_freshness_evidence_missing',
        'source_inspection_unavailable',
      ]),
    );
  });

  it('blocks when the current effect inventory omits a pre-checkpoint effect', () => {
    const plan = CheckpointRecoveryPolicy.plan({
      requestId: 'request-incomplete-effects',
      checkpoint: { ...checkpoint(), externalEffectRefs: ['effect:before-checkpoint'] },
      current: current(),
      preserveCurrent: false,
    }).toSnapshot();

    expect(plan.decision).toBe('blocked');
    expect(plan.blockerReasons).toContain('external_effect_inventory_incomplete');
  });
});
