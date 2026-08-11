import type {
  InspectWorkCheckpoint,
  InspectWorkCheckpointInput,
  ListWorkCheckpoints,
  ListWorkCheckpointsInput,
  PlanWorkCheckpointRecovery,
  PlanWorkCheckpointRecoveryInput,
  WorkCheckpointListItem,
} from '../ports/inbound/plan-work-checkpoint-recovery.js';
import type { RecoveryPlanningIdentityProvider } from '../ports/outbound/recovery-planning-identity-provider.js';
import type { WorkCheckpointReader } from '../ports/outbound/work-checkpoint-reader.js';
import type { WorkspaceRecoveryStateReader } from '../ports/outbound/workspace-recovery-state-reader.js';
import {
  CheckpointRecoveryPolicy,
  WorkCheckpoint,
  type WorkCheckpointRecoveryPlanSnapshot,
  type WorkCheckpointSnapshot,
} from '../../domain/work-history/index.js';

export class WorkCheckpointNotFoundError extends Error {
  constructor(checkpointRef: string) {
    super(`Work checkpoint not found: ${checkpointRef}`);
    this.name = 'WorkCheckpointNotFoundError';
  }
}

export class PlanWorkCheckpointRecoveryUseCase
  implements PlanWorkCheckpointRecovery, ListWorkCheckpoints, InspectWorkCheckpoint
{
  constructor(
    private readonly checkpoints: WorkCheckpointReader,
    private readonly workspace: WorkspaceRecoveryStateReader,
    private readonly identities: RecoveryPlanningIdentityProvider,
  ) {}

  async listCheckpoints(
    input: ListWorkCheckpointsInput,
  ): Promise<readonly WorkCheckpointListItem[]> {
    const checkpoints = await this.checkpoints.listCheckpoints(input.sessionRef);
    return checkpoints
      .map(checkpoint => WorkCheckpoint.rehydrate(checkpoint).toSnapshot())
      .filter(checkpoint => checkpoint.sessionRef === input.sessionRef)
      .sort((left, right) => {
        const offset = right.canonicalEventOffset - left.canonicalEventOffset;
        return offset === 0 ? left.checkpointId.localeCompare(right.checkpointId) : offset;
      })
      .map(checkpoint => ({
        checkpointRef: checkpoint.checkpointId,
        checkpointKind: checkpoint.checkpointKind,
        recoveryEpoch: checkpoint.recoveryEpoch,
        canonicalEventOffset: checkpoint.canonicalEventOffset,
        createdAt: checkpoint.createdAt,
        createdBy: checkpoint.createdBy,
      }));
  }

  async inspectCheckpoint(input: InspectWorkCheckpointInput): Promise<WorkCheckpointSnapshot> {
    const checkpoint = await this.getCheckpoint(input.sessionRef, input.checkpointRef);
    return WorkCheckpoint.rehydrate(checkpoint).toSnapshot();
  }

  async plan(input: PlanWorkCheckpointRecoveryInput): Promise<WorkCheckpointRecoveryPlanSnapshot> {
    const checkpoint = await this.getCheckpoint(input.sessionRef, input.checkpointRef);
    const current = await this.workspace.inspectRecoveryState({
      sessionRef: input.sessionRef,
      checkpoint,
    });
    const preserveCurrent = input.preserveCurrent ?? false;
    const identity = this.identities.createIdentity({
      requestId: input.requestId,
      sessionRef: input.sessionRef,
      checkpointRef: input.checkpointRef,
      preserveCurrent,
      checkpoint,
      current,
    });

    return CheckpointRecoveryPolicy.plan({
      planId: identity.planId,
      requestId: input.requestId,
      requestDigest: identity.requestDigest,
      checkpoint,
      current,
      preserveCurrent,
    }).toSnapshot();
  }

  private async getCheckpoint(
    sessionRef: string,
    checkpointRef: string,
  ): Promise<WorkCheckpointSnapshot> {
    const checkpoint = await this.checkpoints.getCheckpoint(sessionRef, checkpointRef);
    if (!checkpoint) throw new WorkCheckpointNotFoundError(checkpointRef);
    if (checkpoint.sessionRef !== sessionRef) throw new WorkCheckpointNotFoundError(checkpointRef);
    return checkpoint;
  }
}
