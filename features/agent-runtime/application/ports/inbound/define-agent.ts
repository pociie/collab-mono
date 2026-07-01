import type { AgentTier } from '../../../domain/agent-definition/index.js';

export type AgentDefinitionOutcome = { agentId: string };

export interface DefineAgent {
  conduct(input: {
    id: string;
    tier: AgentTier;
    name: string;
    role: string;
    baseAgentId?: string;
  }): AgentDefinitionOutcome;
}
