import { workAreaEnabled } from '../../../domain/project/project.js';
import type { EnableWorkArea } from '../../ports/inbound/enable-work-area.js';
import type { ProjectRepository } from '../../ports/outbound/repositories.js';
import { ProjectNotFoundError } from '../project-enrollment/archive-project-use-case.js';

export const createEnableWorkAreaUseCase = (repo: ProjectRepository): EnableWorkArea => ({
  conduct({ projectId, areaId }) {
    const project = repo.findById(projectId);
    if (!project) throw new ProjectNotFoundError(projectId);
    const updated = workAreaEnabled(project, areaId);
    repo.save(updated);
    return updated;
  },
});
