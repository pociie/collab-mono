import { repositoryDisconnected } from '../../../domain/project/project.js';
import type { DisconnectRepository } from '../../ports/inbound/disconnect-repository.js';
import type { ProjectRepository } from '../../ports/outbound/repositories.js';
import { ProjectNotFoundError } from '../project-enrollment/archive-project-use-case.js';

export const createDisconnectRepositoryUseCase = (
  repo: ProjectRepository,
): DisconnectRepository => ({
  conduct({ projectId, connectionId }) {
    const project = repo.findById(projectId);
    if (!project) throw new ProjectNotFoundError(projectId);
    const updated = repositoryDisconnected(project, connectionId);
    repo.save(updated);
    return updated;
  },
});
