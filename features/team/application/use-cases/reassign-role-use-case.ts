import { roleReassigned } from '../../domain/index.js';
import type { ReassignRole } from '../ports/inbound/reassign-role.js';
import type { TeamRepository } from '../ports/outbound/repositories.js';
import { TeamNotFoundError } from './enroll-member-use-case.js';

export const createReassignRoleUseCase = (repo: TeamRepository): ReassignRole => ({
  conduct({ teamId, userId, role }) {
    const team = repo.findById(teamId);
    if (!team) throw new TeamNotFoundError(teamId);
    const updated = roleReassigned(team, userId, role);
    repo.save(updated);
    return updated;
  },
});
