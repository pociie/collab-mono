import type { TeamDashboardSummaryDto } from '../../../read-model.js';

export interface ReadTeamDashboardSummaryInput {
  readonly teamId: string;
}

export interface ReadTeamDashboardSummary {
  conduct(input: ReadTeamDashboardSummaryInput): Promise<TeamDashboardSummaryDto>;
}
