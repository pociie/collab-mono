import type { HarnessConfig, AgentCollaborationFlow } from '../../../domain/index.js';

export interface ConfigureCollaborationFlow {
  conduct(input: {
    teamId: string;
    flow: AgentCollaborationFlow;
  }): HarnessConfig;
}
