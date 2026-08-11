import type {
  WorkCheckpointRecoveryPlanSnapshot,
  WorkCheckpointSnapshot,
} from '../../../domain/work-history/index.js';

export interface PlanWorkCheckpointRecoveryInput {
  readonly requestId: string;
  readonly sessionRef: string;
  readonly checkpointRef: string;
  readonly preserveCurrent?: boolean;
}

export interface PlanWorkCheckpointRecovery {
  plan(input: PlanWorkCheckpointRecoveryInput): Promise<WorkCheckpointRecoveryPlanSnapshot>;
}

export interface ListWorkCheckpointsInput {
  readonly sessionRef: string;
}

export interface WorkCheckpointListItem {
  readonly checkpointRef: string;
  readonly checkpointKind: WorkCheckpointSnapshot['checkpointKind'];
  readonly recoveryEpoch: number;
  readonly canonicalEventOffset: number;
  readonly createdAt: string;
  readonly createdBy: string;
}

export interface ListWorkCheckpoints {
  listCheckpoints(input: ListWorkCheckpointsInput): Promise<readonly WorkCheckpointListItem[]>;
}

export interface InspectWorkCheckpointInput {
  readonly sessionRef: string;
  readonly checkpointRef: string;
}

export interface InspectWorkCheckpoint {
  inspectCheckpoint(input: InspectWorkCheckpointInput): Promise<WorkCheckpointSnapshot>;
}
