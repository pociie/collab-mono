import type { WorkspaceDashboardOverviewDto } from '../../../read-model.js';

export interface ReadDashboardOverviewInput {
  readonly teamId: string;
  readonly activeDocId?: string;
}

export interface ReadDashboardOverview {
  conduct(input: ReadDashboardOverviewInput): Promise<WorkspaceDashboardOverviewDto>;
}
