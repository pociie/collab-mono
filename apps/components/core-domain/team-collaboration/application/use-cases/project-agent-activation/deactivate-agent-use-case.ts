import { agentDeactivated } from '../../../domain/project/project.js';
import type { DeactivateAgent } from '../../ports/inbound/deactivate-agent.js';
import type { ProjectRepository } from '../../ports/outbound/repositories.js';
import { ProjectNotFoundError } from '../project-enrollment/archive-project-use-case.js';

export const createDeactivateAgentUseCase = (repo: ProjectRepository): DeactivateAgent => ({
  conduct({ projectId, agentId }) {
    const project = repo.findById(projectId);
    if (!project) throw new ProjectNotFoundError(projectId);
    const updated = agentDeactivated(project, agentId);
    repo.save(updated);
    return updated;
  },
});
