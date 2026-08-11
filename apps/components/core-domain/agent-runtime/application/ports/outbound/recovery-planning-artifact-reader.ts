import type {
  WorkCheckpointSnapshot,
  WorkspaceCheckpointArtifactInspection,
} from '../../../domain/work-history/index.js';

export interface RecoveryPlanningArtifactReader {
  inspectCheckpointArtifacts(
    checkpoint: WorkCheckpointSnapshot,
  ): Promise<readonly WorkspaceCheckpointArtifactInspection[]>;
}
