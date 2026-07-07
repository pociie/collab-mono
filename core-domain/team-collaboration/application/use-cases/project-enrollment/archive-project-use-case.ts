import { projectArchived } from '../../../domain/project/project.js';
import type { ArchiveProject } from '../../ports/inbound/archive-project.js';
import type { ProjectRepository } from '../../ports/outbound/repositories.js';

export class ProjectNotFoundError extends Error {
  constructor(projectId: string) {
    super(`Project not found: ${projectId}`);
    this.name = 'ProjectNotFoundError';
  }
}

export const createArchiveProjectUseCase = (repo: ProjectRepository): ArchiveProject => ({
  conduct({ projectId }) {
    const project = repo.findById(projectId);
    if (!project) throw new ProjectNotFoundError(projectId);
    const updated = projectArchived(project);
    repo.save(updated);
    return updated;
  },
});
