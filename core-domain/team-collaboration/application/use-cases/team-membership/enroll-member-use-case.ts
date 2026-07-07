import { memberEnrolled } from '../../../domain/team/team.js';
import type { EnrollMember } from '../../ports/inbound/enroll-member.js';
import type { TeamRepository } from '../../ports/outbound/repositories.js';
import type { EventPublisher } from '../../ports/outbound/event-publisher.js';

export class TeamNotFoundError extends Error {
  constructor(teamId: string) {
    super(`Team not found: ${teamId}`);
    this.name = 'TeamNotFoundError';
  }
}

export const createEnrollMemberUseCase = (
  teamRepo: TeamRepository,
  eventPublisher?: EventPublisher,
): EnrollMember => ({
  conduct({ teamId, userId, role, title }) {
    const team = teamRepo.findById(teamId);
    if (!team) throw new TeamNotFoundError(teamId);
    const updated = memberEnrolled(team, userId, role, new Date(), title);
    teamRepo.save(updated);
    eventPublisher?.publish({ kind: 'MemberEnrolled', teamId, userId, role, occurredAt: new Date() });
    return updated;
  },
});
