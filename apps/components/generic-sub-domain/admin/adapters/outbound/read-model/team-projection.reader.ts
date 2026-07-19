import { Inject, Injectable } from '@nestjs/common';
import type {
  TeamDashboardSummaryDto,
  TeamNavigationDto,
  WorkAreaCatalogDto,
  WorkspaceContextDto,
} from '@collab/app-admin';
import type { TeamStoreRecord } from '@collab/feature-team-collaboration/read-model';
import {
  projectTeamDashboard,
  projectTeamNavigation,
  projectTeamWorkAreaCatalog,
  projectTeamWorkspaceContext,
} from '@collab/feature-team-collaboration/read-model';
import type { StorageStatus } from '../storage/runtime-config/storage-config.service.js';
import { TeamStorageSession } from '../storage/team-storage-session.js';

@Injectable()
export class TeamProjectionReader {
  constructor(@Inject(TeamStorageSession) private readonly session: TeamStorageSession) {}

  private get teams(): TeamStoreRecord[] {
    return this.session.allTeams();
  }

  async ensureFresh(): Promise<void> {
    await this.session.ensureFresh();
  }

  allTeams(): TeamStoreRecord[] {
    return this.session.allTeams();
  }

  get status(): StorageStatus {
    return this.session.status;
  }

  findNavigation(requestedTeamId?: string): TeamNavigationDto {
    return projectTeamNavigation(this.teams, requestedTeamId);
  }

  findWorkAreaCatalog(teamId: string): WorkAreaCatalogDto | undefined {
    return projectTeamWorkAreaCatalog(this.teams, teamId);
  }

  findDashboard(teamId: string): TeamDashboardSummaryDto | undefined {
    return projectTeamDashboard(this.teams, teamId);
  }

  findWorkspaceContext(teamId: string, userId: string): WorkspaceContextDto | undefined {
    return projectTeamWorkspaceContext(this.teams, teamId, userId);
  }
}
