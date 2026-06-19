import type { Team, MemberRole } from '../../../domain/index.js';

export interface EnrollMember {
  conduct(input: {
    teamId: string;
    userId: string;
    role: MemberRole;
    title?: string;
  }): Team;
}
