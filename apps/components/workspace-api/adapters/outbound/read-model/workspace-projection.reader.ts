import { Injectable } from '@nestjs/common';
import {
  projectWorkspaceData,
  projectWorkspaceOverview,
} from '@collab/feature-workspace-model/read-model';
import type {
  MissionWorkspaceSummaryDto,
  WorkspaceDashboardDeadlinesDto,
  WorkspaceDashboardOverviewDto,
  WorkspaceDataDto,
} from '@collab/app-workspace-api';
import { WorkspaceStorageSession } from '../storage/workspace-storage-session.js';

@Injectable()
export class WorkspaceProjectionReader {
  constructor(private readonly session: WorkspaceStorageSession) {}

  async ensureFresh(): Promise<void> {
    await this.session.ensureFresh();
  }

  get status() {
    return this.session.status;
  }

  findWorkspaceData(teamId: string, projectId?: string): WorkspaceDataDto {
    const snapshot = this.session.snapshot;
    const teamDocs = snapshot.documents.filter(
      doc =>
        (doc.doc.teamId ?? 'default') === teamId &&
        // Docs with an empty/unset projectId (e.g. Notion rows missing the ProjectId field)
        // are treated as "unassigned" and shown in every project scope.
        (projectId ? (!doc.doc.projectId || doc.doc.projectId === projectId) : true),
    );
    return projectWorkspaceData(
      teamDocs,
      snapshot.source,
      snapshot.revision,
      snapshot.syncedAt,
    );
  }

  findDashboardOverview(
    teamId: string,
    activeDocId?: string,
  ): WorkspaceDashboardOverviewDto | undefined {
    const snapshot = this.session.snapshot;
    const teamDocs = snapshot.documents.filter(
      doc => (doc.doc.teamId ?? 'default') === teamId,
    );
    return projectWorkspaceOverview(
      teamDocs,
      snapshot.source,
      snapshot.revision,
      snapshot.syncedAt,
      activeDocId,
      snapshot.workAreaCatalog,
    );
  }

  findMissionSummary(missionId: string): MissionWorkspaceSummaryDto | undefined {
    return this.session.snapshot.summaries.find(s => s.missionId === missionId);
  }

  findDashboardDeadlines(teamId: string): WorkspaceDashboardDeadlinesDto | undefined {
    return this.session.snapshot.deadlines.find(d => d.teamId === teamId);
  }
}
