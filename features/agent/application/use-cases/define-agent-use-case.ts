import { agentDefined } from '../../domain/index.js';
import type { DefineAgent, AgentDefinitionOutcome } from '../ports/inbound/define-agent.js';
import type { AgentDefinitionRepository } from '../ports/outbound/repositories.js';

export const createDefineAgentUseCase = (
  repo: AgentDefinitionRepository,
): DefineAgent => ({
  conduct({ id, tier, name, role, baseAgentId }) {
    const agent = agentDefined(id, tier, name, role, baseAgentId);
    repo.save(agent);
    return { agentId: agent.id } satisfies AgentDefinitionOutcome;
  },
});
