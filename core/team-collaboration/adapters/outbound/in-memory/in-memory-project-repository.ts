import type { Project } from '../../../domain/project/project.js';
import type { ProjectRepository } from '../../../application/ports/outbound/repositories.js';

export class InMemoryProjectRepository implements ProjectRepository {
  private readonly store = new Map<string, Project>();

  findById(id: string): Project | undefined {
    return this.store.get(id);
  }

  findByTeam(teamId: string): Project[] {
    return [...this.store.values()].filter(p => p.teamId === teamId);
  }

  save(project: Project): void {
    this.store.set(project.id, project);
  }
}
