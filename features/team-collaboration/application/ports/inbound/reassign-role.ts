import type { Team, MemberRole } from '../../../domain/index.js';

export interface ReassignRole {
  conduct(input: { teamId: string; userId: string; role: MemberRole }): Team;
}
