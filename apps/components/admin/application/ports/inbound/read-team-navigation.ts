import type { TeamNavigationDto } from '../../../read-model.js';

export interface ReadTeamNavigationInput {
  readonly activeTeamId?: string;
}

export interface ReadTeamNavigation {
  conduct(input: ReadTeamNavigationInput): Promise<TeamNavigationDto>;
}
