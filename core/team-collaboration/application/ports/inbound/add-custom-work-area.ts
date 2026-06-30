import type { Team } from '../../../domain/team/team.js';

export interface AddCustomWorkArea {
  conduct(input: { teamId: string; id: string; label: string; desc: string }): Team;
}
