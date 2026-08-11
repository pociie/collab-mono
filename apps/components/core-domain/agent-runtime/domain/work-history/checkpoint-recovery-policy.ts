import { WorkCheckpoint, type WorkCheckpointSnapshot } from './work-checkpoint.js';
import { WorkHistoryInvariantError } from './work-history-event.js';

export type WorkspaceResourceChange = 'added' | 'changed' | 'deleted';
export type WorkspaceResourceOwnership = 'owned' | 'unowned' | 'conflicted';
export type WorkspaceResourceContentKind = 'text' | 'binary' | 'absent' | 'unknown';
export type WorkspaceCheckpointArtifactState = 'available' | 'missing' | 'corrupt' | 'not_required';

export interface WorkspaceResourceDrift {
  readonly resourceRef: string;
  readonly change: WorkspaceResourceChange;
  readonly ownership: WorkspaceResourceOwnership;
  readonly contentKind?: WorkspaceResourceContentKind;
  readonly checkpointDigest?: string;
  readonly currentDigest?: string;
  readonly checkpointArtifactRef?: string;
  readonly checkpointArtifactState?: WorkspaceCheckpointArtifactState;
  readonly overlapsResourceRef?: string;
  readonly inspectionFailure?: string;
  readonly restorable: boolean;
}

export interface WorkspaceCheckpointArtifactInspection {
  readonly resourceRef: string;
  readonly artifactRef?: string;
  readonly expectedDigest: string;
  readonly actualDigest?: string;
  readonly contentKind?: Exclude<WorkspaceResourceContentKind, 'absent'>;
  readonly state: WorkspaceCheckpointArtifactState;
}

export interface WorkspaceExternalEffect {
  readonly effectRef: string;
  readonly reversible: boolean;
  readonly compensatorRef?: string;
}

export interface WorkspaceRecoveryStateSnapshot {
  readonly sessionRef: string;
  readonly sessionRevision?: number;
  readonly recoveryEpoch: number;
  readonly canonicalEventOffset: number;
  readonly projectionCanonicalEventOffset?: number;
  readonly projectionRevision: number;
  readonly projectionCursorRef?: string;
  readonly projectionState: 'fresh' | 'stale' | 'rebuild_required' | 'failed';
  readonly stateDigest: string;
  readonly sourceRevisionRef?: string;
  readonly workspaceIdentityRef?: string;
  readonly inspectedAt?: string;
  readonly planExpiresAt?: string;
  readonly claimSetDigest?: string;
  readonly externalEffectSetDigest?: string;
  readonly authorityDecision?: {
    readonly decisionRef: string;
    readonly scopeRef: string;
    readonly outcome: 'approved' | 'denied';
    readonly expiresAt?: string;
  };
  readonly sourceInspectionState?: 'ready' | 'failed';
  readonly sourceInspectionFailure?: string;
  readonly resourceDrift: readonly WorkspaceResourceDrift[];
  readonly checkpointArtifacts?: readonly WorkspaceCheckpointArtifactInspection[];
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
  readonly restoreAction?: 'write_checkpoint_content' | 'delete_added_resource';
  readonly resourceChange?: WorkspaceResourceChange;
  readonly contentKind?: WorkspaceResourceContentKind;
  readonly expectedCurrentDigest?: string;
  readonly checkpointDigest?: string;
  readonly checkpointArtifactRef?: string;
  readonly compensatorRef?: string;
}

export interface WorkCheckpointRecoveryPlanSnapshot {
  readonly planId: string;
  readonly requestId: string;
  readonly requestDigest: string;
  readonly sessionRef: string;
  readonly targetCheckpointRef: string;
  readonly targetRecoveryEpoch: number;
  readonly nextRecoveryEpoch: number;
  readonly targetStateDigest: string;
  readonly inspectedStateDigest: string;
  readonly inspectedSourceRevisionRef?: string;
  readonly inspectedSessionRevision: number;
  readonly inspectedCanonicalEventOffset: number;
  readonly inspectedProjectionRevision: number;
  readonly inspectedProjectionCursorRef: string;
  readonly inspectedWorkspaceIdentityRef: string;
  readonly inspectedAt: string;
  readonly planExpiresAt: string;
  readonly currentClaimSetDigest: string;
  readonly externalEffectSetDigest: string;
  readonly authorityDecisionRef: string;
  readonly authorityScopeRef: string;
  readonly authorityDecision: 'approved' | 'denied' | 'unavailable';
  readonly freshnessBinding: string;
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
  readonly planId?: string;
  readonly requestId: string;
  readonly requestDigest?: string;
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

function stableIdentity(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableIdentity).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.entries(value as Record<string, unknown>)
      .filter(([, item]) => item !== undefined)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, item]) => `${JSON.stringify(key)}:${stableIdentity(item)}`)
      .join(',')}}`;
  }
  return JSON.stringify(value);
}

function timestamp(value: string | undefined, fallback: string, field: string): string {
  const normalized = value ?? fallback;
  if (!Number.isFinite(Date.parse(normalized))) {
    throw new WorkHistoryInvariantError(`${field} must be an ISO-compatible timestamp`);
  }
  return normalized;
}

function cloneOperation(value: WorkCheckpointRecoveryOperation): WorkCheckpointRecoveryOperation {
  return { ...value };
}

function operationForDrift(
  drift: WorkspaceResourceDrift,
  checkpointResources: ReadonlyMap<string, WorkCheckpointSnapshot['resourceSnapshots'][number]>,
): WorkCheckpointRecoveryOperation {
  const checkpointResource = checkpointResources.get(drift.resourceRef);
  const restoreAction = checkpointResource
    ? ('write_checkpoint_content' as const)
    : ('delete_added_resource' as const);
  return {
    kind: 'restore_resource',
    targetRef: drift.resourceRef,
    requiresApproval: true,
    restoreAction,
    resourceChange: drift.change,
    contentKind: drift.contentKind ?? 'unknown',
    expectedCurrentDigest: drift.currentDigest,
    checkpointDigest: checkpointResource?.contentDigest ?? drift.checkpointDigest,
    checkpointArtifactRef: checkpointResource?.artifactRef ?? drift.checkpointArtifactRef,
  };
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
    const requestDigest = input.requestDigest
      ? digest(input.requestDigest, 'requestDigest')
      : '0'.repeat(64);
    const checkpoint =
      input.checkpoint instanceof WorkCheckpoint
        ? input.checkpoint
        : WorkCheckpoint.rehydrate(input.checkpoint);
    const target = checkpoint.toSnapshot();
    const currentSession = required(input.current.sessionRef, 'current.sessionRef');
    const missingFreshnessEvidence =
      input.current.sessionRevision === undefined ||
      input.current.projectionCanonicalEventOffset === undefined ||
      input.current.projectionCursorRef === undefined ||
      input.current.workspaceIdentityRef === undefined ||
      input.current.inspectedAt === undefined ||
      (input.current.planExpiresAt === undefined &&
        input.current.authorityDecision?.expiresAt === undefined) ||
      input.current.claimSetDigest === undefined ||
      input.current.externalEffectSetDigest === undefined;
    const currentRecoveryEpoch = counter(input.current.recoveryEpoch, 'current.recoveryEpoch');
    const inspectedSessionRevision = counter(
      input.current.sessionRevision ?? 0,
      'current.sessionRevision',
    );
    const currentEventOffset = counter(
      input.current.canonicalEventOffset,
      'current.canonicalEventOffset',
    );
    const projectionEventOffset = counter(
      input.current.projectionCanonicalEventOffset ?? currentEventOffset,
      'current.projectionCanonicalEventOffset',
    );
    const inspectedProjectionRevision = counter(
      input.current.projectionRevision,
      'current.projectionRevision',
    );
    const inspectedProjectionCursorRef = required(
      input.current.projectionCursorRef ?? 'unavailable:projection-cursor',
      'current.projectionCursorRef',
    );
    const inspectedWorkspaceIdentityRef = required(
      input.current.workspaceIdentityRef ?? 'unavailable:workspace-identity',
      'current.workspaceIdentityRef',
    );
    const inspectedAt = timestamp(
      input.current.inspectedAt,
      '1970-01-01T00:00:00.000Z',
      'current.inspectedAt',
    );
    const declaredPlanExpiresAt = timestamp(
      input.current.planExpiresAt ?? input.current.authorityDecision?.expiresAt,
      '1970-01-01T00:00:00.000Z',
      'current.planExpiresAt',
    );
    const authorityExpiresAt = input.current.authorityDecision?.expiresAt
      ? timestamp(
          input.current.authorityDecision.expiresAt,
          declaredPlanExpiresAt,
          'current.authorityDecision.expiresAt',
        )
      : undefined;
    const planExpiresAt =
      authorityExpiresAt && Date.parse(authorityExpiresAt) < Date.parse(declaredPlanExpiresAt)
        ? authorityExpiresAt
        : declaredPlanExpiresAt;
    const currentClaimSetDigest = digest(
      input.current.claimSetDigest ?? '0'.repeat(64),
      'current.claimSetDigest',
    );
    const externalEffectSetDigest = digest(
      input.current.externalEffectSetDigest ?? '0'.repeat(64),
      'current.externalEffectSetDigest',
    );
    const authorityDecisionRef = required(
      input.current.authorityDecision?.decisionRef ?? 'unavailable:authority-decision',
      'current.authorityDecision.decisionRef',
    );
    const authorityScopeRef = required(
      input.current.authorityDecision?.scopeRef ?? 'unavailable:authority-scope',
      'current.authorityDecision.scopeRef',
    );
    const authorityDecision = input.current.authorityDecision?.outcome ?? 'unavailable';
    const freshnessBinding = stableIdentity({
      authorityDecision,
      authorityDecisionRef,
      authorityScopeRef,
      currentClaimSetDigest,
      externalEffectSetDigest,
      inspectedAt,
      inspectedCanonicalEventOffset: currentEventOffset,
      inspectedProjectionCursorRef,
      inspectedProjectionRevision,
      inspectedSessionRevision,
      inspectedWorkspaceIdentityRef,
      planExpiresAt,
      recoveryEpoch: currentRecoveryEpoch,
      sessionRef: currentSession,
    });
    const planId = required(
      input.planId ?? `recovery-plan:${requestId}:${encodeURIComponent(freshnessBinding)}`,
      'planId',
    );
    digest(input.current.stateDigest, 'current.stateDigest');
    const driftRefs = input.current.resourceDrift.map(drift =>
      required(drift.resourceRef, 'resourceDrift.resourceRef'),
    );
    const artifactRefs = (input.current.checkpointArtifacts ?? []).map(artifact =>
      required(artifact.resourceRef, 'checkpointArtifacts.resourceRef'),
    );
    const effectRefs = input.current.externalEffects.map(effect =>
      required(effect.effectRef, 'externalEffects.effectRef'),
    );
    assertUnique(driftRefs, 'resourceDrift');
    assertUnique(artifactRefs, 'checkpointArtifacts');
    assertUnique(effectRefs, 'externalEffects');
    for (const drift of input.current.resourceDrift) {
      if (drift.currentDigest) digest(drift.currentDigest, 'resourceDrift.currentDigest');
      if (drift.checkpointDigest) digest(drift.checkpointDigest, 'resourceDrift.checkpointDigest');
      if (drift.overlapsResourceRef) {
        required(drift.overlapsResourceRef, 'resourceDrift.overlapsResourceRef');
      }
      if (drift.inspectionFailure) {
        required(drift.inspectionFailure, 'resourceDrift.inspectionFailure');
      }
    }
    for (const artifact of input.current.checkpointArtifacts ?? []) {
      digest(artifact.expectedDigest, 'checkpointArtifacts.expectedDigest');
      if (artifact.actualDigest) digest(artifact.actualDigest, 'checkpointArtifacts.actualDigest');
      if (artifact.artifactRef) required(artifact.artifactRef, 'checkpointArtifacts.artifactRef');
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
    const sortedDrift = [...input.current.resourceDrift].sort((left, right) =>
      left.resourceRef.localeCompare(right.resourceRef),
    );
    const restorable = sortedDrift.filter(drift => drift.ownership === 'owned' && drift.restorable);
    const unsafeDrift = sortedDrift.filter(
      drift =>
        drift.ownership === 'conflicted' || (drift.ownership === 'owned' && !drift.restorable),
    );
    const unownedDrift = sortedDrift.filter(drift => drift.ownership === 'unowned');
    const checkpointEffectRefs = new Set(target.externalEffectRefs);
    const postCheckpointEffects = input.current.externalEffects.filter(
      effect => !checkpointEffectRefs.has(effect.effectRef),
    );
    const uncompensatedEffects = postCheckpointEffects.filter(
      effect => !effect.reversible || !effect.compensatorRef,
    );
    const artifactFailures = (input.current.checkpointArtifacts ?? []).filter(
      artifact => artifact.state === 'missing' || artifact.state === 'corrupt',
    );
    const checkpointResources = new Map(
      target.resourceSnapshots.map(resource => [resource.resourceRef, resource] as const),
    );

    if (missingFreshnessEvidence) blockers.push('recovery_freshness_evidence_missing');
    if (!input.current.authorityDecision) blockers.push('recovery_authority_unavailable');
    if (input.current.sourceInspectionState !== 'ready') {
      blockers.push(
        input.current.sourceInspectionState === 'failed'
          ? 'source_inspection_failed'
          : 'source_inspection_unavailable',
      );
    }
    if (
      target.resourceSnapshots.some(resource => resource.recovery === 'restorable') &&
      input.current.checkpointArtifacts === undefined
    ) {
      blockers.push('checkpoint_artifact_inspection_unavailable');
    }
    if (target.externalEffectRefs.some(ref => !effectRefs.includes(ref))) {
      blockers.push('external_effect_inventory_incomplete');
    }

    for (const artifact of input.current.checkpointArtifacts ?? []) {
      const checkpointResource = checkpointResources.get(artifact.resourceRef);
      if (!checkpointResource || checkpointResource.contentDigest !== artifact.expectedDigest) {
        blockers.push('checkpoint_artifact_metadata_mismatch');
      }
      if (
        artifact.state === 'available' &&
        (!artifact.actualDigest || artifact.actualDigest !== artifact.expectedDigest)
      ) {
        blockers.push('checkpoint_artifact_corrupt');
      }
      if (checkpointResource?.recovery === 'restorable' && artifact.state === 'not_required') {
        blockers.push('checkpoint_artifact_missing');
      }
    }
    for (const drift of sortedDrift) {
      const checkpointResource = checkpointResources.get(drift.resourceRef);
      if (drift.ownership === 'owned') {
        if (drift.change === 'added' && checkpointResource) {
          blockers.push('source_drift_contradictory');
        }
        if (drift.change !== 'added' && !checkpointResource) {
          blockers.push('checkpoint_resource_missing');
        }
        if (drift.change !== 'deleted' && !drift.currentDigest) {
          blockers.push('current_resource_digest_missing');
        }
      }
      if (
        checkpointResource &&
        drift.checkpointDigest &&
        drift.checkpointDigest !== checkpointResource.contentDigest
      ) {
        blockers.push('checkpoint_resource_digest_mismatch');
      }
      if (drift.checkpointArtifactState === 'missing') {
        blockers.push('checkpoint_artifact_missing');
      }
      if (drift.checkpointArtifactState === 'corrupt') {
        blockers.push('checkpoint_artifact_corrupt');
      }
    }
    if (input.current.checkpointArtifacts !== undefined) {
      const inspectedResources = new Set(
        input.current.checkpointArtifacts.map(artifact => artifact.resourceRef),
      );
      if (
        target.resourceSnapshots.some(
          resource =>
            resource.recovery === 'restorable' && !inspectedResources.has(resource.resourceRef),
        )
      ) {
        blockers.push('checkpoint_artifact_missing');
      }
    }

    if (sortedDrift.some(drift => drift.inspectionFailure)) {
      blockers.push('source_resource_inspection_failed');
    }
    if (input.current.projectionState === 'failed') blockers.push('projection_failed');
    if (
      input.current.projectionState === 'stale' ||
      input.current.projectionState === 'rebuild_required' ||
      projectionEventOffset !== currentEventOffset ||
      inspectedProjectionRevision !== inspectedSessionRevision
    ) {
      blockers.push('projection_not_fresh');
      operations.push({
        kind: 'rebuild_projection',
        targetRef: target.checkpointId,
        requiresApproval: false,
      });
    }
    if (currentEventOffset < target.canonicalEventOffset) {
      blockers.push('canonical_event_position_precedes_checkpoint');
    }
    if (inspectedSessionRevision < target.sessionRevision) {
      blockers.push('session_revision_precedes_checkpoint');
    }
    if (artifactFailures.some(artifact => artifact.state === 'missing')) {
      blockers.push('checkpoint_artifact_missing');
    }
    if (artifactFailures.some(artifact => artifact.state === 'corrupt')) {
      blockers.push('checkpoint_artifact_corrupt');
    }
    if (uncompensatedEffects.length > 0) blockers.push('external_effect_not_compensable');
    if (authorityDecision === 'denied') blockers.push('recovery_authority_denied');
    if (authorityDecision === 'unavailable') blockers.push('recovery_authority_unavailable');
    if (
      planExpiresAt !== '1970-01-01T00:00:00.000Z' &&
      Date.parse(inspectedAt) >= Date.parse(planExpiresAt)
    ) {
      blockers.push('recovery_plan_expired');
    }

    let mode: WorkCheckpointRecoveryMode;
    if (input.preserveCurrent || unownedDrift.length > 0) {
      mode = 'fork_from_checkpoint';
      operations.unshift({
        kind: 'preserve_current_state',
        targetRef: target.checkpointId,
        requiresApproval: false,
      });
    } else if (sortedDrift.length === 0) {
      mode = 'resume';
    } else {
      mode = 'restore_owned_paths';
      approvals.push('tracked_or_untracked_source_restore');
      operations.push(...restorable.map(drift => operationForDrift(drift, checkpointResources)));
    }

    if (mode === 'restore_owned_paths' && unsafeDrift.length > 0) {
      blockers.push(
        unsafeDrift.some(drift => drift.ownership === 'conflicted')
          ? 'unowned_overlap'
          : 'owned_resource_not_safely_restorable',
      );
    }
    if (mode !== 'resume') {
      const affected = new Set(
        mode === 'restore_owned_paths' ? restorable.map(value => value.resourceRef) : driftRefs,
      );
      if (
        target.resourceSnapshots.some(
          resource => affected.has(resource.resourceRef) && resource.recovery !== 'restorable',
        )
      ) {
        blockers.push('checkpoint_resource_not_restorable');
      }
    }

    for (const effect of [...postCheckpointEffects].sort((left, right) =>
      left.effectRef.localeCompare(right.effectRef),
    )) {
      if (effect.reversible && effect.compensatorRef) {
        approvals.push('external_compensation');
        operations.push({
          kind: 'compensate_external_effect',
          targetRef: effect.effectRef,
          requiresApproval: true,
          compensatorRef: effect.compensatorRef,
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
      planId,
      requestId,
      requestDigest,
      sessionRef: target.sessionRef,
      targetCheckpointRef: target.checkpointId,
      targetRecoveryEpoch: target.recoveryEpoch,
      nextRecoveryEpoch: currentRecoveryEpoch + 1,
      targetStateDigest: target.stateDigest,
      inspectedStateDigest: input.current.stateDigest,
      inspectedSourceRevisionRef: input.current.sourceRevisionRef,
      inspectedSessionRevision,
      inspectedCanonicalEventOffset: currentEventOffset,
      inspectedProjectionRevision,
      inspectedProjectionCursorRef,
      inspectedWorkspaceIdentityRef,
      inspectedAt,
      planExpiresAt,
      currentClaimSetDigest,
      externalEffectSetDigest,
      authorityDecisionRef,
      authorityScopeRef,
      authorityDecision,
      freshnessBinding,
      mode,
      decision,
      requiresSafetyCheckpoint: true,
      restoreResourceRefs:
        mode === 'restore_owned_paths'
          ? uniqueSorted(restorable.map(value => value.resourceRef))
          : [],
      preservedResourceRefs: mode === 'fork_from_checkpoint' ? uniqueSorted(driftRefs) : [],
      externalEffectRefs: uniqueSorted(postCheckpointEffects.map(value => value.effectRef)),
      approvalReasons,
      blockerReasons,
      invalidatedValidationRefs: [...target.validationRefs].sort(),
      operations,
    });
  }
}
