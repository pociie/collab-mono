import { agentActivated } from '../../../domain/project/project.js';
import type { ActivateAgent } from '../../ports/inbound/activate-agent.js';
import type { ProjectRepository } from '../../ports/outbound/repositories.js';
import type { AgentReader } from '../../ports/outbound/agent-reader.js';
import { ProjectNotFoundError } from '../project-enrollment/archive-project-use-case.js';

export class AgentNotFoundError extends Error {
  constructor(agentId: string) {
    super(`Agent not found: ${agentId}`);
    this.name = 'AgentNotFoundError';
  }
}

export const createActivateAgentUseCase = (
  projectRepo: ProjectRepository,
  agentReader?: AgentReader,
): ActivateAgent => ({
  conduct({ projectId, agentId }) {
    const project = projectRepo.findById(projectId);
    if (!project) throw new ProjectNotFoundError(projectId);
    if (agentReader) {
      const [summary] = agentReader.findSummaries([agentId]);
      if (!summary) throw new AgentNotFoundError(agentId);
    }
    const updated = agentActivated(project, agentId);
    projectRepo.save(updated);
    return updated;
  },
});
