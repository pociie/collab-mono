import type { WorkspaceRecoveryStateSnapshot } from '../../../domain/work-history/index.js';

export interface WorkspaceRecoveryStateReader {
  inspectRecoveryState(sessionRef: string): Promise<WorkspaceRecoveryStateSnapshot>;
}
