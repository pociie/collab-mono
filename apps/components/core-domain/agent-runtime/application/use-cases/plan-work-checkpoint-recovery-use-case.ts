import type {
  PlanWorkCheckpointRecovery,
  PlanWorkCheckpointRecoveryInput,
} from '../ports/inbound/plan-work-checkpoint-recovery.js';
import type { WorkCheckpointReader } from '../ports/outbound/work-checkpoint-reader.js';
import type { WorkspaceRecoveryStateReader } from '../ports/outbound/workspace-recovery-state-reader.js';
import {
  CheckpointRecoveryPolicy,
  type WorkCheckpointRecoveryPlanSnapshot,
} from '../../domain/work-history/index.js';

export class WorkCheckpointNotFoundError extends Error {
  constructor(checkpointRef: string) {
    super(`Work checkpoint not found: ${checkpointRef}`);
    this.name = 'WorkCheckpointNotFoundError';
  }
}

export class PlanWorkCheckpointRecoveryUseCase implements PlanWorkCheckpointRecovery {
  constructor(
    private readonly checkpoints: WorkCheckpointReader,
    private readonly workspace: WorkspaceRecoveryStateReader,
  ) {}

  async plan(input: PlanWorkCheckpointRecoveryInput): Promise<WorkCheckpointRecoveryPlanSnapshot> {
    const checkpoint = await this.checkpoints.getCheckpoint(input.sessionRef, input.checkpointRef);
    if (!checkpoint) throw new WorkCheckpointNotFoundError(input.checkpointRef);
    const current = await this.workspace.inspectRecoveryState(input.sessionRef);

    return CheckpointRecoveryPolicy.plan({
      requestId: input.requestId,
      checkpoint,
      current,
      preserveCurrent: input.preserveCurrent ?? false,
    }).toSnapshot();
  }
}
