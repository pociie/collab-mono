import { workAreaRemoved } from '../../../domain/team/team.js';
import type { RemoveCustomWorkArea } from '../../ports/inbound/remove-custom-work-area.js';
import type { TeamRepository } from '../../ports/outbound/repositories.js';
import { TeamNotFoundError } from '../team-membership/enroll-member-use-case.js';

export const createRemoveCustomWorkAreaUseCase = (repo: TeamRepository): RemoveCustomWorkArea => ({
  conduct({ teamId, areaId }) {
    const team = repo.findById(teamId);
    if (!team) throw new TeamNotFoundError(teamId);
    const updated = workAreaRemoved(team, areaId);
    repo.save(updated);
    return updated;
  },
});
