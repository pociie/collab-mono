import type {
  MissionWorkspaceSummaryDto,
  WorkspaceDashboardDeadlinesDto,
  WorkspaceDashboardOverviewDto,
  WorkspaceDataDto,
} from '../../../read-model.js';

export interface WorkspaceProjectionStatus {
  readonly current?: string;
  readonly revision: string;
  readonly lastSyncedAt?: string;
  readonly itemCount: number;
  readonly error?: string;
}

export interface WorkspaceProjectionReaderPort {
  readonly status: WorkspaceProjectionStatus;
  ensureFresh(): Promise<void>;
  findWorkspaceData(
    teamId: string,
    projectId?: string,
    allowedProjectIds?: readonly string[],
  ): WorkspaceDataDto;
  findDashboardOverview(
    teamId: string,
    activeDocId?: string,
    allowedProjectIds?: readonly string[],
  ): WorkspaceDashboardOverviewDto | undefined;
  findMissionSummary(missionId: string): MissionWorkspaceSummaryDto | undefined;
  findDashboardDeadlines(teamId: string): WorkspaceDashboardDeadlinesDto | undefined;
  findScopedRevision(
    teamId: string,
    allowedProjectIds: readonly string[],
  ): { readonly revision: string; readonly syncedAt?: string };
}
