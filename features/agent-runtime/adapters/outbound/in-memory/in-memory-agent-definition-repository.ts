import type { AgentDefinition, AgentTier } from '../../../domain/agent-definition/agent-definition.js';
import type { AgentDefinitionRepository } from '../../../application/ports/outbound/repositories.js';

export class InMemoryAgentDefinitionRepository implements AgentDefinitionRepository {
  private readonly store = new Map<string, AgentDefinition>();

  findById(id: string): AgentDefinition | undefined {
    return this.store.get(id);
  }

  findByTier(tier: AgentTier): AgentDefinition[] {
    return [...this.store.values()].filter(a => a.tier === tier);
  }

  findByBaseAgent(baseAgentId: string): AgentDefinition[] {
    return [...this.store.values()].filter(a => a.baseAgentId === baseAgentId);
  }

  save(agent: AgentDefinition): void {
    this.store.set(agent.id, agent);
  }
}
