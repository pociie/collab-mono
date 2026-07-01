import type { Team } from '../../../domain/team/team.js';

export interface RemoveCustomWorkArea {
  conduct(input: { teamId: string; areaId: string }): Team;
}
