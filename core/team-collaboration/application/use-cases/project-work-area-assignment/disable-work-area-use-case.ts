import { workAreaDisabled } from '../../../domain/project/project.js';
import type { DisableWorkArea } from '../../ports/inbound/disable-work-area.js';
import type { ProjectRepository } from '../../ports/outbound/repositories.js';
import { ProjectNotFoundError } from '../project-enrollment/archive-project-use-case.js';

export const createDisableWorkAreaUseCase = (repo: ProjectRepository): DisableWorkArea => ({
  conduct({ projectId, areaId }) {
    const project = repo.findById(projectId);
    if (!project) throw new ProjectNotFoundError(projectId);
    const updated = workAreaDisabled(project, areaId);
    repo.save(updated);
    return updated;
  },
});
