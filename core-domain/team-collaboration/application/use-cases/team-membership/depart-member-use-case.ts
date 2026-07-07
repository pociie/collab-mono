import { memberDeparted } from '../../../domain/team/team.js';
import type { DepartMember } from '../../ports/inbound/depart-member.js';
import type { TeamRepository } from '../../ports/outbound/repositories.js';
import { TeamNotFoundError } from '../team-membership/enroll-member-use-case.js';

export const createDepartMemberUseCase = (repo: TeamRepository): DepartMember => ({
  conduct({ teamId, userId }) {
    const team = repo.findById(teamId);
    if (!team) throw new TeamNotFoundError(teamId);
    const updated = memberDeparted(team, userId);
    repo.save(updated);
    return updated;
  },
});
