import type { HarnessConfig } from '../../../domain/harness/harness-config.js';
import type { AgentCollaborationFlow } from '../../../domain/harness/collaboration-flow.js';

export interface ConfigureCollaborationFlow {
  conduct(input: {
    teamId: string;
    flow: AgentCollaborationFlow;
  }): HarnessConfig;
}
