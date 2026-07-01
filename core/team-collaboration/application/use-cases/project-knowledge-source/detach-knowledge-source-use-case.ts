import { knowledgeSourceDetached } from '../../../domain/project/project.js';
import type { DetachKnowledgeSource } from '../../ports/inbound/detach-knowledge-source.js';
import type { ProjectRepository } from '../../ports/outbound/repositories.js';
import { ProjectNotFoundError } from '../project-enrollment/archive-project-use-case.js';

export const createDetachKnowledgeSourceUseCase = (
  repo: ProjectRepository,
): DetachKnowledgeSource => ({
  conduct({ projectId, sourceId }) {
    const project = repo.findById(projectId);
    if (!project) throw new ProjectNotFoundError(projectId);
    const updated = knowledgeSourceDetached(project, sourceId);
    repo.save(updated);
    return updated;
  },
});
