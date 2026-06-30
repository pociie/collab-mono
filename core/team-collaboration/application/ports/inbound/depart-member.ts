import type { Team } from '../../../domain/team/team.js';

export interface DepartMember {
  conduct(input: { teamId: string; userId: string }): Team;
}
