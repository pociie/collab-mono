import type { Team } from '../../../domain/index.js';

export interface DepartMember {
  conduct(input: { teamId: string; userId: string }): Team;
}
