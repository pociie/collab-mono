import type { Team } from '../../../domain/index.js';

export interface RemoveCustomWorkArea {
  conduct(input: { teamId: string; areaId: string }): Team;
}
