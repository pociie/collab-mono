import type { HarnessConfig } from '../../../domain/harness/harness-config.js';

export interface RemoveCollaborationFlow {
  conduct(input: { teamId: string; flowId: string }): HarnessConfig;
}
