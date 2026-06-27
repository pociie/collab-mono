import { teamArchived } from '../../domain/index.js';
import type { ArchiveTeam } from '../ports/inbound/archive-team.js';
import type { TeamRepository } from '../ports/outbound/repositories.js';
import { TeamNotFoundError } from './enroll-member-use-case.js';

export const createArchiveTeamUseCase = (repo: TeamRepository): ArchiveTeam => ({
  conduct({ teamId }) {
    const team = repo.findById(teamId);
    if (!team) throw new TeamNotFoundError(teamId);
    const updated = teamArchived(team);
    repo.save(updated);
    return updated;
  },
});
