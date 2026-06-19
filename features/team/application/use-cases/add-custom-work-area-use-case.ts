import { workAreaAdded } from '../../domain/index.js';
import type { AddCustomWorkArea } from '../ports/inbound/add-custom-work-area.js';
import type { TeamRepository } from '../ports/outbound/repositories.js';
import { TeamNotFoundError } from './enroll-member-use-case.js';

export const createAddCustomWorkAreaUseCase = (repo: TeamRepository): AddCustomWorkArea => ({
  conduct({ teamId, id, label, desc }) {
    const team = repo.findById(teamId);
    if (!team) throw new TeamNotFoundError(teamId);
    const updated = workAreaAdded(team, id, { label, desc });
    repo.save(updated);
    return updated;
  },
});
