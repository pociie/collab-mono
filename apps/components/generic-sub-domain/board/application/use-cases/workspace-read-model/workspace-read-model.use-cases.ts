import { resourceNotFound, serviceUnavailable } from '../../../domain/errors/use-case-error.js';
import type { WorkspaceProjectionReaderPort } from '../../ports/outbound/workspace-projection-reader.js';
import type { ReadDashboardDeadlines } from '../../ports/inbound/read-dashboard-deadlines.js';
import type { ReadDashboardOverview } from '../../ports/inbound/read-dashboard-overview.js';
import type { ReadStoredMissionSummary } from '../../ports/inbound/read-stored-mission-summary.js';
import type { ReadWorkspaceData } from '../../ports/inbound/read-workspace-data.js';
import type {
  ReadWorkspaceDiagnostics,
  ReadWorkspaceRevision,
} from '../../ports/inbound/read-workspace-runtime.js';

export class ReadWorkspaceDataViewUseCase implements ReadWorkspaceData {
  constructor(private readonly projection: WorkspaceProjectionReaderPort) {}

  async conduct(input: {
    teamId: string;
    projectId?: string;
    allowedProjectIds?: readonly string[];
  }) {
    await this.projection.ensureFresh();
    const data = this.projection.findWorkspaceData(
      input.teamId,
      input.projectId,
      input.allowedProjectIds,
    );
    if (this.projection.status.error && data.missions.length === 0) {
      throw serviceUnavailable(this.projection.status.error);
    }
    return data;
  }
}

export class ReadWorkspaceDashboardOverviewUseCase implements ReadDashboardOverview {
  constructor(private readonly projection: WorkspaceProjectionReaderPort) {}

  async conduct(input: {
    teamId: string;
    activeDocId?: string;
    allowedProjectIds?: readonly string[];
  }) {
    await this.projection.ensureFresh();
    const overview = this.projection.findDashboardOverview(
      input.teamId,
      input.activeDocId,
      input.allowedProjectIds,
    );
    if (!overview) {
      if (this.projection.status.error) {
        throw serviceUnavailable(this.projection.status.error);
      }
      throw resourceNotFound('workspace dashboard not found');
    }
    return overview;
  }
}

export class ReadWorkspaceDashboardDeadlinesUseCase implements ReadDashboardDeadlines {
  constructor(private readonly projection: WorkspaceProjectionReaderPort) {}

  async conduct(input: { teamId: string }) {
    await this.projection.ensureFresh();
    const deadlines = this.projection.findDashboardDeadlines(input.teamId);
    if (!deadlines) {
      if (this.projection.status.error) {
        throw serviceUnavailable(this.projection.status.error);
      }
      throw resourceNotFound('deadline data not found');
    }
    return deadlines;
  }
}

export class ReadStoredMissionSummaryUseCase implements ReadStoredMissionSummary {
  constructor(private readonly projection: WorkspaceProjectionReaderPort) {}

  async conduct(input: { missionId: string }) {
    await this.projection.ensureFresh();
    const storedSummary = this.projection.findMissionSummary(input.missionId);
    if (storedSummary) return storedSummary;
    if (this.projection.status.error) {
      throw serviceUnavailable(this.projection.status.error);
    }
    return undefined;
  }
}

export class ReadWorkspaceRevisionUseCase implements ReadWorkspaceRevision {
  constructor(private readonly projection: WorkspaceProjectionReaderPort) {}

  async conduct(input: { teamId: string; allowedProjectIds: readonly string[] }) {
    await this.projection.ensureFresh();
    return this.projection.findScopedRevision(input.teamId, input.allowedProjectIds);
  }
}

export class ReadWorkspaceDiagnosticsUseCase implements ReadWorkspaceDiagnostics {
  constructor(private readonly projection: WorkspaceProjectionReaderPort) {}

  async conduct(input: { teamId?: string }) {
    await this.projection.ensureFresh();
    const status = this.projection.status;
    const data = this.projection.findWorkspaceData(input.teamId ?? '', undefined);
    const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

    return {
      adapter: status.current ?? 'none',
      revision: status.revision,
      totalDocs: status.itemCount,
      error: status.error,
      docs: data.documents.map(doc => ({
        id: doc.id,
        title: doc.title,
        teamId: doc.teamId,
        projectId: doc.projectId,
        workAreaId: doc.workAreaId,
        dueDateRaw: doc.dueDate,
        dueDateValid: ISO_DATE_RE.test(doc.dueDate),
      })),
    };
  }
}
