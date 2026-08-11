import type {
  WorkCheckpointSnapshot,
  WorkspaceRecoveryStateSnapshot,
} from '../../../domain/work-history/index.js';

export interface RecoveryPlanningIdentityInput {
  readonly requestId: string;
  readonly sessionRef: string;
  readonly checkpointRef: string;
  readonly preserveCurrent: boolean;
  readonly checkpoint: WorkCheckpointSnapshot;
  readonly current: WorkspaceRecoveryStateSnapshot;
}

export interface RecoveryPlanningIdentity {
  readonly planId: string;
  readonly requestDigest: string;
}

export interface RecoveryPlanningIdentityProvider {
  createIdentity(input: RecoveryPlanningIdentityInput): RecoveryPlanningIdentity;
}
