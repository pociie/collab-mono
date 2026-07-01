import type {
  AgentDefinition,
} from '../../domain/agent-definition/index.js';
import {
  AgentDefinitionPresence,
} from '../../domain/agent-definition/index.js';
import type {
  AgentDefinitionRepository,
} from '../ports/outbound/repositories.js';

export interface AgentDefinitionRequirement {
  find(agentId: string): AgentDefinition;
}

export class RequiredAgentDefinition implements AgentDefinitionRequirement {
  constructor(private readonly repo: AgentDefinitionRepository) {}

  find(agentId: string): AgentDefinition {
    return AgentDefinitionPresence.from({
      agentId,
      definition: this.repo.findById(agentId),
    }).definition();
  }
}
