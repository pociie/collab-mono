import type { WorkCheckpointSnapshot } from '../../../domain/work-history/index.js';

export interface WorkCheckpointReader {
  listCheckpoints(sessionRef: string): Promise<readonly WorkCheckpointSnapshot[]>;
  getCheckpoint(sessionRef: string, checkpointRef: string): Promise<WorkCheckpointSnapshot | null>;
}
