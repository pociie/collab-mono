import type { WorkCheckpointRecoveryPlanSnapshot } from '../../../domain/work-history/index.js';

export interface PlanWorkCheckpointRecoveryInput {
  readonly requestId: string;
  readonly sessionRef: string;
  readonly checkpointRef: string;
  readonly preserveCurrent?: boolean;
}

export interface PlanWorkCheckpointRecovery {
  plan(input: PlanWorkCheckpointRecoveryInput): Promise<WorkCheckpointRecoveryPlanSnapshot>;
}
