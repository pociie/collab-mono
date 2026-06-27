import { knowledgeSourceAttached } from '../../domain/index.js';
import type { AttachKnowledgeSource } from '../ports/inbound/attach-knowledge-source.js';
import type { ProjectRepository } from '../ports/outbound/repositories.js';
import { ProjectNotFoundError } from './archive-project-use-case.js';

export const createAttachKnowledgeSourceUseCase = (
  repo: ProjectRepository,
): AttachKnowledgeSource => ({
  conduct({ projectId, id, name, origin, ref }) {
    const project = repo.findById(projectId);
    if (!project) throw new ProjectNotFoundError(projectId);
    const updated = knowledgeSourceAttached(project, {
      id,
      name,
      origin,
      ref,
      attachedAt: new Date(),
    });
    repo.save(updated);
    return updated;
  },
});
