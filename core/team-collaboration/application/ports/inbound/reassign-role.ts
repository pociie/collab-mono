import type { Team } from '../../../domain/team/team.js';
import type { MemberRole } from '../../../domain/team/team-role.js';

export interface ReassignRole {
  conduct(input: { teamId: string; userId: string; role: MemberRole }): Team;
}
