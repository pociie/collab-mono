import { WorkHistoryInvariantError } from './work-history-event.js';

export type WorkCheckpointKind =
  | 'activation'
  | 'output'
  | 'validation'
  | 'pre_fan_in'
  | 'post_fan_in'
  | 'pause'
  | 'recovery'
  | 'delivery'
  | 'manual'
  | 'close';

export interface WorkCheckpointResourceSnapshot {
  readonly resourceRef: string;
  readonly ownershipClaimRef: string;
  readonly contentDigest: string;
  readonly artifactRef?: string;
  readonly recovery: 'restorable' | 'reference_only';
}

export interface WorkCheckpointSnapshot {
  readonly checkpointId: string;
  readonly checkpointKind: WorkCheckpointKind;
  readonly sessionRef: string;
  readonly sliceRef: string;
  readonly runRef: string;
  readonly recoveryEpoch: number;
  readonly canonicalEventOffset: number;
  readonly sessionSequence: number;
  readonly sessionRevision: number;
  readonly projectionRevision: number;
  readonly stateDigest: string;
  readonly sourceRevisionRef?: string;
  readonly resourceSnapshots: readonly WorkCheckpointResourceSnapshot[];
  readonly validationRefs: readonly string[];
  readonly decisionRefs: readonly string[];
  readonly externalEffectRefs: readonly string[];
  readonly continuationRef: string;
  readonly createdAt: string;
  readonly createdBy: string;
}

const SHA256 = /^[a-f0-9]{64}$/;
const CHECKPOINT_KINDS = new Set<WorkCheckpointKind>([
  'activation',
  'output',
  'validation',
  'pre_fan_in',
  'post_fan_in',
  'pause',
  'recovery',
  'delivery',
  'manual',
  'close',
]);
const RESOURCE_RECOVERY_KINDS = new Set<WorkCheckpointResourceSnapshot['recovery']>([
  'restorable',
  'reference_only',
]);

function text(value: string, field: string): string {
  const normalized = value.trim();
  if (!normalized) throw new WorkHistoryInvariantError(`${field} must not be empty`);
  return normalized;
}

function counter(value: number, field: string, minimum = 0): number {
  if (!Number.isSafeInteger(value) || value < minimum) {
    throw new WorkHistoryInvariantError(
      `${field} must be an integer greater than or equal to ${minimum}`,
    );
  }
  return value;
}

function digest(value: string, field: string): string {
  if (!SHA256.test(value)) {
    throw new WorkHistoryInvariantError(`${field} must be a lowercase SHA-256 digest`);
  }
  return value;
}

function refs(values: readonly string[], field: string): readonly string[] {
  const normalized = values.map(value => text(value, field));
  if (new Set(normalized).size !== normalized.length) {
    throw new WorkHistoryInvariantError(`${field} must not contain duplicates`);
  }
  return normalized;
}

function resourceSnapshots(
  values: readonly WorkCheckpointResourceSnapshot[],
): readonly WorkCheckpointResourceSnapshot[] {
  const snapshots = values.map(value => ({
    resourceRef: text(value.resourceRef, 'resourceRef'),
    ownershipClaimRef: text(value.ownershipClaimRef, 'ownershipClaimRef'),
    contentDigest: digest(value.contentDigest, 'contentDigest'),
    artifactRef: value.artifactRef ? text(value.artifactRef, 'artifactRef') : undefined,
    recovery: value.recovery,
  }));
  if (new Set(snapshots.map(value => value.resourceRef)).size !== snapshots.length) {
    throw new WorkHistoryInvariantError('resourceSnapshots must have unique resourceRef values');
  }
  for (const snapshot of snapshots) {
    if (!RESOURCE_RECOVERY_KINDS.has(snapshot.recovery)) {
      throw new WorkHistoryInvariantError('resource snapshot recovery is not supported');
    }
    if (snapshot.recovery === 'restorable' && !snapshot.artifactRef) {
      throw new WorkHistoryInvariantError('restorable resource snapshot requires artifactRef');
    }
  }
  return snapshots;
}

export class WorkCheckpoint {
  private constructor(private readonly value: WorkCheckpointSnapshot) {}

  static create(input: WorkCheckpointSnapshot): WorkCheckpoint {
    if (!CHECKPOINT_KINDS.has(input.checkpointKind)) {
      throw new WorkHistoryInvariantError('checkpointKind is not supported');
    }
    if (!Number.isFinite(Date.parse(input.createdAt))) {
      throw new WorkHistoryInvariantError('createdAt must be an ISO-compatible timestamp');
    }
    return new WorkCheckpoint({
      checkpointId: text(input.checkpointId, 'checkpointId'),
      checkpointKind: input.checkpointKind,
      sessionRef: text(input.sessionRef, 'sessionRef'),
      sliceRef: text(input.sliceRef, 'sliceRef'),
      runRef: text(input.runRef, 'runRef'),
      recoveryEpoch: counter(input.recoveryEpoch, 'recoveryEpoch'),
      canonicalEventOffset: counter(input.canonicalEventOffset, 'canonicalEventOffset'),
      sessionSequence: counter(input.sessionSequence, 'sessionSequence', 1),
      sessionRevision: counter(input.sessionRevision, 'sessionRevision'),
      projectionRevision: counter(input.projectionRevision, 'projectionRevision'),
      stateDigest: digest(input.stateDigest, 'stateDigest'),
      sourceRevisionRef: input.sourceRevisionRef
        ? text(input.sourceRevisionRef, 'sourceRevisionRef')
        : undefined,
      resourceSnapshots: resourceSnapshots(input.resourceSnapshots),
      validationRefs: refs(input.validationRefs, 'validationRefs'),
      decisionRefs: refs(input.decisionRefs, 'decisionRefs'),
      externalEffectRefs: refs(input.externalEffectRefs, 'externalEffectRefs'),
      continuationRef: text(input.continuationRef, 'continuationRef'),
      createdAt: input.createdAt,
      createdBy: text(input.createdBy, 'createdBy'),
    });
  }

  static rehydrate(snapshot: WorkCheckpointSnapshot): WorkCheckpoint {
    return this.create(snapshot);
  }

  sessionRef(): string {
    return this.value.sessionRef;
  }

  recoveryEpoch(): number {
    return this.value.recoveryEpoch;
  }

  resources(): readonly WorkCheckpointResourceSnapshot[] {
    return this.value.resourceSnapshots.map(value => ({ ...value }));
  }

  toSnapshot(): WorkCheckpointSnapshot {
    return {
      ...this.value,
      resourceSnapshots: this.value.resourceSnapshots.map(value => ({ ...value })),
      validationRefs: [...this.value.validationRefs],
      decisionRefs: [...this.value.decisionRefs],
      externalEffectRefs: [...this.value.externalEffectRefs],
    };
  }
}
