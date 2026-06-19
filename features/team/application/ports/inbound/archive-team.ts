import type { Team } from '../../../domain/index.js';

export interface ArchiveTeam {
  conduct(input: { teamId: string }): Team;
}
