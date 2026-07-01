import type {
  TeamDashboardSummaryDto,
  TeamNavigationDto,
  WorkAreaCatalogDto,
  WorkspaceContextDto,
} from '../../../read-model.js';
import type { TeamStoreRecord } from '@collab/feature-team-collaboration/read-model';

export interface TeamProjectionStatus {
  readonly current?: string;
  readonly available: readonly string[];
  readonly revision?: string;
  readonly lastSyncedAt?: string;
  readonly itemCount?: number;
  readonly error?: string;
}

export interface TeamProjectionReaderPort {
  readonly status: TeamProjectionStatus;
  ensureFresh(): Promise<void>;
  allTeams(): TeamStoreRecord[];
  findNavigation(requestedTeamId?: string): TeamNavigationDto;
  findWorkAreaCatalog(teamId: string): WorkAreaCatalogDto | undefined;
  findDashboard(teamId: string): TeamDashboardSummaryDto | undefined;
  findWorkspaceContext(teamId: string, userId: string): WorkspaceContextDto | undefined;
}
