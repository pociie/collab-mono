import type {
  WorkCheckpointSnapshot,
  WorkspaceRecoveryStateSnapshot,
} from '../../../domain/work-history/index.js';

export interface InspectWorkspaceRecoveryStateInput {
  readonly sessionRef: string;
  readonly checkpoint: WorkCheckpointSnapshot;
}

export interface WorkspaceRecoveryStateReader {
  inspectRecoveryState(
    input: InspectWorkspaceRecoveryStateInput,
  ): Promise<WorkspaceRecoveryStateSnapshot>;
}
