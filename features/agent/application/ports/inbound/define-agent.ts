import type { AgentTier } from '../../../domain/index.js';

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
