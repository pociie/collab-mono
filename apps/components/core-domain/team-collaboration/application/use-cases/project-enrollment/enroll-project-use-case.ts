import { projectEnrolled } from '../../../domain/project/project.js';
import type { EnrollProject } from '../../ports/inbound/enroll-project.js';
import type { ProjectRepository } from '../../ports/outbound/repositories.js';
import type { EventPublisher } from '../../ports/outbound/event-publisher.js';

export const createEnrollProjectUseCase = (
  repo: ProjectRepository,
  eventPublisher?: EventPublisher,
): EnrollProject => ({
  conduct({ id, teamId, name, description, color }) {
    const project = projectEnrolled(id, teamId, name, new Date(), { description, color });
    repo.save(project);
    eventPublisher?.publish({
      kind: 'ProjectEnrolled',
      teamId,
      projectId: id,
      name,
      occurredAt: new Date(),
    });
    return project;
  },
});
