import type { WorkspaceDashboardDeadlinesDto } from '../../../read-model.js';

export interface ReadDashboardDeadlinesInput {
  readonly teamId: string;
}

export interface ReadDashboardDeadlines {
  conduct(input: ReadDashboardDeadlinesInput): Promise<WorkspaceDashboardDeadlinesDto>;
}
