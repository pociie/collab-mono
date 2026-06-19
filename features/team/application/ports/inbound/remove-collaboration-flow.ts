import type { HarnessConfig } from '../../../domain/index.js';

export interface RemoveCollaborationFlow {
  conduct(input: { teamId: string; flowId: string }): HarnessConfig;
}
