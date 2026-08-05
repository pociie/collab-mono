import { Inject, Injectable } from '@nestjs/common';
import { createHash } from 'node:crypto';
import {
  projectWorkspaceData,
  projectWorkspaceOverview,
} from '@collab/feature-workspace-model/read-model';
import type {
  MissionWorkspaceSummaryDto,
  WorkspaceDashboardDeadlinesDto,
  WorkspaceDashboardOverviewDto,
  WorkspaceDataDto,
} from '@collab/app-board';
import { WorkspaceStorageSession } from '../storage/workspace-storage-session.js';

@Injectable()
export class WorkspaceProjectionReader {
  constructor(@Inject(WorkspaceStorageSession) private readonly session: WorkspaceStorageSession) {}

  async ensureFresh(): Promise<void> {
    await this.session.ensureFresh();
  }

  get status() {
    return this.session.status;
  }

  findWorkspaceData(
    teamId: string,
    projectId?: string,
    allowedProjectIds?: readonly string[],
  ): WorkspaceDataDto {
    const snapshot = this.session.snapshot;
    const allowed = allowedProjectIds ? new Set(allowedProjectIds) : undefined;
    const teamDocs = snapshot.documents.filter(
      doc =>
        (doc.doc.teamId ?? 'default') === teamId &&
        (!allowed || allowed.has(doc.doc.projectId)) &&
        // Docs with an empty/unset projectId (e.g. Notion rows missing the ProjectId field)
        // are treated as "unassigned" and shown in every project scope.
        (projectId ? !doc.doc.projectId || doc.doc.projectId === projectId : true),
    );
    return projectWorkspaceData(teamDocs, snapshot.source, snapshot.revision, snapshot.syncedAt);
  }

  findDashboardOverview(
    teamId: string,
    activeDocId?: string,
    allowedProjectIds?: readonly string[],
  ): WorkspaceDashboardOverviewDto | undefined {
    const snapshot = this.session.snapshot;
    const allowed = allowedProjectIds ? new Set(allowedProjectIds) : undefined;
    const teamDocs = snapshot.documents.filter(
      doc =>
        (doc.doc.teamId ?? 'default') === teamId && (!allowed || allowed.has(doc.doc.projectId)),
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

  findScopedRevision(
    teamId: string,
    allowedProjectIds: readonly string[],
  ): { readonly revision: string; readonly syncedAt?: string } {
    const allowed = new Set(allowedProjectIds);
    const documents = this.session.snapshot.documents
      .filter(
        document =>
          (document.doc.teamId ?? 'default') === teamId && allowed.has(document.doc.projectId),
      )
      .sort((left, right) => left.doc.id.localeCompare(right.doc.id));
    const revision = createHash('sha256')
      .update(JSON.stringify(documents), 'utf8')
      .digest('base64url');
    const syncedAt = documents
      .map(document => document.doc.syncedAt)
      .filter((value): value is string => typeof value === 'string')
      .sort()
      .at(-1);
    return { revision, ...(syncedAt ? { syncedAt } : {}) };
  }
}
