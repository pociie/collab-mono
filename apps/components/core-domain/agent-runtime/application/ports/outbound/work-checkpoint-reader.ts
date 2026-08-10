import type { WorkCheckpointSnapshot } from '../../../domain/work-history/index.js';

export interface WorkCheckpointReader {
  getCheckpoint(sessionRef: string, checkpointRef: string): Promise<WorkCheckpointSnapshot | null>;
}
