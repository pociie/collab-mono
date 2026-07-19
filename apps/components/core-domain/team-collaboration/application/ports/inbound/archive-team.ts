import type { Team } from '../../../domain/team/team.js';

export interface ArchiveTeam {
  conduct(input: { teamId: string }): Team;
}
