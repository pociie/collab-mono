import { WorkCheckpoint, type WorkCheckpointSnapshot } from './work-checkpoint.js';
import { WorkHistoryInvariantError } from './work-history-event.js';

export type WorkspaceResourceChange = 'added' | 'changed' | 'deleted';
export type WorkspaceResourceOwnership = 'owned' | 'unowned' | 'conflicted';

export interface WorkspaceResourceDrift {
  readonly resourceRef: string;
  readonly change: WorkspaceResourceChange;
  readonly ownership: WorkspaceResourceOwnership;
  readonly currentDigest?: string;
  readonly restorable: boolean;
}

export interface WorkspaceExternalEffect {
  readonly effectRef: string;
  readonly reversible: boolean;
  readonly compensatorRef?: string;
}

export interface WorkspaceRecoveryStateSnapshot {
  readonly sessionRef: string;
  readonly recoveryEpoch: number;
  readonly canonicalEventOffset: number;
  readonly projectionRevision: number;
  readonly projectionState: 'fresh' | 'stale' | 'rebuild_required' | 'failed';
  readonly stateDigest: string;
  readonly resourceDrift: readonly WorkspaceResourceDrift[];
  readonly externalEffects: readonly WorkspaceExternalEffect[];
}

export type WorkCheckpointRecoveryMode = 'resume' | 'restore_owned_paths' | 'fork_from_checkpoint';

export type WorkCheckpointRecoveryDecision = 'ready' | 'approval_required' | 'blocked';

export type WorkCheckpointRecoveryOperationKind =
  | 'preserve_current_state'
  | 'rebuild_projection'
  | 'restore_resource'
  | 'compensate_external_effect'
  | 'reaudit_ownership'
  | 'run_invalidated_validation'
  | 'start_recovery_epoch';

export interface WorkCheckpointRecoveryOperation {
  readonly kind: WorkCheckpointRecoveryOperationKind;
  readonly targetRef: string;
  readonly requiresApproval: boolean;
}

export interface WorkCheckpointRecoveryPlanSnapshot {
  readonly requestId: string;
  readonly sessionRef: string;
  readonly targetCheckpointRef: string;
  readonly targetRecoveryEpoch: number;
  readonly nextRecoveryEpoch: number;
  readonly mode: WorkCheckpointRecoveryMode;
  readonly decision: WorkCheckpointRecoveryDecision;
  readonly requiresSafetyCheckpoint: boolean;
  readonly restoreResourceRefs: readonly string[];
  readonly preservedResourceRefs: readonly string[];
  readonly externalEffectRefs: readonly string[];
  readonly approvalReasons: readonly string[];
  readonly blockerReasons: readonly string[];
  readonly invalidatedValidationRefs: readonly string[];
  readonly operations: readonly WorkCheckpointRecoveryOperation[];
}

export interface PlanWorkCheckpointRecoveryPolicyInput {
  readonly requestId: string;
  readonly checkpoint: WorkCheckpoint | WorkCheckpointSnapshot;
  readonly current: WorkspaceRecoveryStateSnapshot;
  readonly preserveCurrent: boolean;
}

function required(value: string, field: string): string {
  const normalized = value.trim();
  if (!normalized) throw new WorkHistoryInvariantError(`${field} must not be empty`);
  return normalized;
}

function uniqueSorted(values: readonly string[]): readonly string[] {
  return [...new Set(values)].sort();
}

function counter(value: number, field: string): number {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new WorkHistoryInvariantError(`${field} must be a non-negative integer`);
  }
  return value;
}

function digest(value: string, field: string): string {
  if (!/^[a-f0-9]{64}$/.test(value)) {
    throw new WorkHistoryInvariantError(`${field} must be a lowercase SHA-256 digest`);
  }
  return value;
}

function assertUnique(values: readonly string[], field: string): void {
  if (new Set(values).size !== values.length) {
    throw new WorkHistoryInvariantError(`${field} must have unique refs`);
  }
}

function cloneOperation(value: WorkCheckpointRecoveryOperation): WorkCheckpointRecoveryOperation {
  return { ...value };
}

export class WorkCheckpointRecoveryPlan {
  private constructor(private readonly value: WorkCheckpointRecoveryPlanSnapshot) {}

  static fromSnapshot(snapshot: WorkCheckpointRecoveryPlanSnapshot): WorkCheckpointRecoveryPlan {
    return new WorkCheckpointRecoveryPlan({
      ...snapshot,
      restoreResourceRefs: [...snapshot.restoreResourceRefs],
      preservedResourceRefs: [...snapshot.preservedResourceRefs],
      externalEffectRefs: [...snapshot.externalEffectRefs],
      approvalReasons: [...snapshot.approvalReasons],
      blockerReasons: [...snapshot.blockerReasons],
      invalidatedValidationRefs: [...snapshot.invalidatedValidationRefs],
      operations: snapshot.operations.map(cloneOperation),
    });
  }

  toSnapshot(): WorkCheckpointRecoveryPlanSnapshot {
    return {
      ...this.value,
      restoreResourceRefs: [...this.value.restoreResourceRefs],
      preservedResourceRefs: [...this.value.preservedResourceRefs],
      externalEffectRefs: [...this.value.externalEffectRefs],
      approvalReasons: [...this.value.approvalReasons],
      blockerReasons: [...this.value.blockerReasons],
      invalidatedValidationRefs: [...this.value.invalidatedValidationRefs],
      operations: this.value.operations.map(cloneOperation),
    };
  }
}

export class CheckpointRecoveryPolicy {
  static plan(input: PlanWorkCheckpointRecoveryPolicyInput): WorkCheckpointRecoveryPlan {
    const requestId = required(input.requestId, 'requestId');
    const checkpoint =
      input.checkpoint instanceof WorkCheckpoint
        ? input.checkpoint
        : WorkCheckpoint.rehydrate(input.checkpoint);
    const target = checkpoint.toSnapshot();
    const currentSession = required(input.current.sessionRef, 'current.sessionRef');
    const currentRecoveryEpoch = counter(input.current.recoveryEpoch, 'current.recoveryEpoch');
    const currentEventOffset = counter(
      input.current.canonicalEventOffset,
      'current.canonicalEventOffset',
    );
    counter(input.current.projectionRevision, 'current.projectionRevision');
    digest(input.current.stateDigest, 'current.stateDigest');
    const driftRefs = input.current.resourceDrift.map(drift =>
      required(drift.resourceRef, 'resourceDrift.resourceRef'),
    );
    const effectRefs = input.current.externalEffects.map(effect =>
      required(effect.effectRef, 'externalEffects.effectRef'),
    );
    assertUnique(driftRefs, 'resourceDrift');
    assertUnique(effectRefs, 'externalEffects');
    for (const drift of input.current.resourceDrift) {
      if (drift.currentDigest) digest(drift.currentDigest, 'resourceDrift.currentDigest');
    }
    for (const effect of input.current.externalEffects) {
      if (effect.compensatorRef) required(effect.compensatorRef, 'externalEffects.compensatorRef');
    }

    if (target.sessionRef !== currentSession) {
      throw new WorkHistoryInvariantError(
        'checkpoint and current state must belong to the same session',
      );
    }
    if (currentRecoveryEpoch < target.recoveryEpoch) {
      throw new WorkHistoryInvariantError(
        'current recovery epoch cannot precede the checkpoint epoch',
      );
    }

    const blockers: string[] = [];
    const approvals: string[] = [];
    const operations: WorkCheckpointRecoveryOperation[] = [];
    const restorable = input.current.resourceDrift.filter(
      drift => drift.ownership === 'owned' && drift.restorable,
    );
    const unsafeDrift = input.current.resourceDrift.filter(
      drift =>
        drift.ownership === 'conflicted' || (drift.ownership === 'owned' && !drift.restorable),
    );
    const unownedDrift = input.current.resourceDrift.filter(drift => drift.ownership === 'unowned');
    const uncompensatedEffects = input.current.externalEffects.filter(
      effect => !effect.reversible || !effect.compensatorRef,
    );

    if (input.current.projectionState === 'failed') blockers.push('projection_failed');
    if (currentEventOffset < target.canonicalEventOffset) {
      blockers.push('canonical_event_position_precedes_checkpoint');
    }
    if (uncompensatedEffects.length > 0) blockers.push('external_effect_not_compensable');

    let mode: WorkCheckpointRecoveryMode;
    if (input.preserveCurrent || unownedDrift.length > 0) {
      mode = 'fork_from_checkpoint';
      operations.push({
        kind: 'preserve_current_state',
        targetRef: target.checkpointId,
        requiresApproval: false,
      });
    } else if (input.current.resourceDrift.length === 0) {
      mode = 'resume';
    } else {
      mode = 'restore_owned_paths';
      approvals.push('tracked_or_untracked_source_restore');
      operations.push(
        ...restorable.map(drift => ({
          kind: 'restore_resource' as const,
          targetRef: drift.resourceRef,
          requiresApproval: true,
        })),
      );
    }

    if (mode === 'restore_owned_paths' && unsafeDrift.length > 0) {
      blockers.push('owned_resource_not_safely_restorable');
    }
    if (
      mode !== 'resume' &&
      target.resourceSnapshots.some(resource => resource.recovery !== 'restorable')
    ) {
      blockers.push('checkpoint_resource_not_restorable');
    }

    if (
      input.current.projectionState === 'stale' ||
      input.current.projectionState === 'rebuild_required'
    ) {
      operations.push({
        kind: 'rebuild_projection',
        targetRef: target.checkpointId,
        requiresApproval: false,
      });
    }

    for (const effect of input.current.externalEffects) {
      if (effect.reversible && effect.compensatorRef) {
        approvals.push('external_compensation');
        operations.push({
          kind: 'compensate_external_effect',
          targetRef: effect.effectRef,
          requiresApproval: true,
        });
      }
    }

    operations.push(
      { kind: 'reaudit_ownership', targetRef: target.sessionRef, requiresApproval: false },
      {
        kind: 'run_invalidated_validation',
        targetRef: target.checkpointId,
        requiresApproval: false,
      },
      {
        kind: 'start_recovery_epoch',
        targetRef: String(currentRecoveryEpoch + 1),
        requiresApproval: false,
      },
    );

    const blockerReasons = uniqueSorted(blockers);
    const approvalReasons = uniqueSorted(approvals);
    const decision: WorkCheckpointRecoveryDecision =
      blockerReasons.length > 0
        ? 'blocked'
        : approvalReasons.length > 0
          ? 'approval_required'
          : 'ready';

    return WorkCheckpointRecoveryPlan.fromSnapshot({
      requestId,
      sessionRef: target.sessionRef,
      targetCheckpointRef: target.checkpointId,
      targetRecoveryEpoch: target.recoveryEpoch,
      nextRecoveryEpoch: currentRecoveryEpoch + 1,
      mode,
      decision,
      requiresSafetyCheckpoint:
        mode !== 'resume' || operations.some(value => value.requiresApproval),
      restoreResourceRefs:
        mode === 'restore_owned_paths'
          ? uniqueSorted(restorable.map(value => value.resourceRef))
          : [],
      preservedResourceRefs: mode === 'fork_from_checkpoint' ? uniqueSorted(driftRefs) : [],
      externalEffectRefs: uniqueSorted(input.current.externalEffects.map(value => value.effectRef)),
      approvalReasons,
      blockerReasons,
      invalidatedValidationRefs: [...target.validationRefs],
      operations,
    });
  }
}
