import { repositoryConnected } from '../../../domain/project/project.js';
import type { ConnectRepository } from '../../ports/inbound/connect-repository.js';
import type { ProjectRepository } from '../../ports/outbound/repositories.js';
import { ProjectNotFoundError } from '../project-enrollment/archive-project-use-case.js';

export const createConnectRepositoryUseCase = (repo: ProjectRepository): ConnectRepository => ({
  conduct({ projectId, id, purpose, kind, label, target, path, syncMode }) {
    const project = repo.findById(projectId);
    if (!project) throw new ProjectNotFoundError(projectId);
    const updated = repositoryConnected(project, {
      id,
      purpose,
      kind,
      label,
      target,
      path,
      syncMode,
      connectedAt: new Date(),
    });
    repo.save(updated);
    return updated;
  },
});
