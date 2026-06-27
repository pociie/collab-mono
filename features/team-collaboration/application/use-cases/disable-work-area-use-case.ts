import { workAreaDisabled } from '../../domain/index.js';
import type { DisableWorkArea } from '../ports/inbound/disable-work-area.js';
import type { ProjectRepository } from '../ports/outbound/repositories.js';
import { ProjectNotFoundError } from './archive-project-use-case.js';

export const createDisableWorkAreaUseCase = (repo: ProjectRepository): DisableWorkArea => ({
  conduct({ projectId, areaId }) {
    const project = repo.findById(projectId);
    if (!project) throw new ProjectNotFoundError(projectId);
    const updated = workAreaDisabled(project, areaId);
    repo.save(updated);
    return updated;
  },
});
