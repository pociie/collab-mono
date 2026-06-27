// [Phase 1] features/agent-runtime AgentDefinitionRepository → AgentReader (in-process)
//
// createAgentReader(agentRepo) wraps the same AgentDefinitionRepository instance
// used by the agent composition so both features share the same in-memory store.
//
// [Phase 2] apps/services/agent 분리 후
//   HTTP GET /agents?ids=... 또는 gRPC AgentService.FindSummaries 호출로 교체.
//   AgentReader 포트 계약은 그대로 유지된다.

import type { AgentDefinitionRepository } from '@collab/feature-agent-runtime';
import type { AgentReader, AgentSummary } from '../../../application/ports/outbound/agent-reader.js';

export const createAgentReader = (
  agentRepo: AgentDefinitionRepository,
): AgentReader => ({
  findSummaries(agentIds: string[]): AgentSummary[] {
    return agentIds.flatMap(id => {
      const agent = agentRepo.findById(id);
      if (!agent) return [];
      return [{ id: agent.id, name: agent.name, role: agent.role, tier: agent.tier }];
    });
  },
});
