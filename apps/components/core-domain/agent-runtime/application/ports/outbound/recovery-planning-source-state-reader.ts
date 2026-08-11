import type {
  WorkCheckpointSnapshot,
  WorkspaceResourceDrift,
} from '../../../domain/work-history/index.js';

export interface InspectRecoveryPlanningSourceStateInput {
  readonly sessionRef: string;
  readonly checkpoint: WorkCheckpointSnapshot;
}

export interface RecoveryPlanningSourceStateSnapshot {
  readonly sourceRevisionRef?: string;
  readonly inspectionState: 'ready' | 'failed';
  readonly inspectionFailure?: string;
  readonly resourceDrift: readonly WorkspaceResourceDrift[];
}

export interface RecoveryPlanningSourceStateReader {
  inspectSourceState(
    input: InspectRecoveryPlanningSourceStateInput,
  ): Promise<RecoveryPlanningSourceStateSnapshot>;
}
