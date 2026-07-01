import type { Team } from '../../../domain/team/team.js';
import type { TeamRepository } from '../../../application/ports/outbound/repositories.js';

export class InMemoryTeamRepository implements TeamRepository {
  private readonly store = new Map<string, Team>();

  findById(id: string): Team | undefined {
    return this.store.get(id);
  }

  findAll(): Team[] {
    return [...this.store.values()];
  }

  findByMember(userId: string): Team[] {
    return [...this.store.values()].filter(t =>
      t.memberships.some(m => m.userId === userId),
    );
  }

  save(team: Team): void {
    this.store.set(team.id, team);
  }
}
