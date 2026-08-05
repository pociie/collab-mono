import { Inject } from '@nestjs/common';
import { QueryHandler, type IQueryHandler } from '@nestjs/cqrs';
import {
  WORKSPACE_MISSION_OVERLAY,
  type WorkspaceMissionOverlay,
} from '../../../../composition/runtime/workspace-runtime.tokens.js';
import {
  READ_WORKSPACE_DASHBOARD_DEADLINES,
  READ_WORKSPACE_DASHBOARD_OVERVIEW,
  READ_WORKSPACE_DATA_VIEW,
  READ_WORKSPACE_DIAGNOSTICS,
  READ_WORKSPACE_REVISION,
  type ReadWorkspaceDashboardDeadlines,
  type ReadWorkspaceDashboardOverview,
  type ReadWorkspaceDataView,
  type ReadWorkspaceDiagnostics,
  type ReadWorkspaceRevision,
} from '../../../../composition/workspace-read-model/workspace-read-model.tokens.js';
import {
  ReadDashboardDeadlinesQuery,
  ReadDashboardOverviewQuery,
  ReadRevisionQuery,
  ReadWorkspaceDataQuery,
  ReadWorkspaceDiagnosticsQuery,
} from './queries.js';
import { mapUseCaseError } from '../use-case-error.mapper.js';

@QueryHandler(ReadWorkspaceDataQuery)
export class ReadWorkspaceDataHandler implements IQueryHandler<ReadWorkspaceDataQuery> {
  constructor(
    @Inject(READ_WORKSPACE_DATA_VIEW)
    private readonly readWorkspaceData: ReadWorkspaceDataView,
    @Inject(WORKSPACE_MISSION_OVERLAY)
    private readonly missionOverlay: WorkspaceMissionOverlay,
  ) {}
  async execute(query: ReadWorkspaceDataQuery) {
    const data = await mapUseCaseError(() =>
      this.readWorkspaceData.conduct({
        teamId: query.teamId,
        projectId: query.projectId,
        allowedProjectIds: query.allowedProjectIds,
      }),
    );
    return {
      ...data,
      missions: data.missions.map(mission => ({
        ...mission,
        reportId: this.missionOverlay.getReportId(mission.id),
        goals: this.missionOverlay.applyToGoals(mission.goals),
      })),
    };
  }
}

@QueryHandler(ReadDashboardOverviewQuery)
export class ReadDashboardOverviewHandler implements IQueryHandler<ReadDashboardOverviewQuery> {
  constructor(
    @Inject(READ_WORKSPACE_DASHBOARD_OVERVIEW)
    private readonly readDashboardOverview: ReadWorkspaceDashboardOverview,
    @Inject(WORKSPACE_MISSION_OVERLAY)
    private readonly missionOverlay: WorkspaceMissionOverlay,
  ) {}
  async execute(query: ReadDashboardOverviewQuery) {
    const overview = await mapUseCaseError(() =>
      this.readDashboardOverview.conduct({
        teamId: query.teamId,
        activeDocId: query.activeDocId,
        allowedProjectIds: query.allowedProjectIds,
      }),
    );
    const docId = overview.activeDocument.id;
    return {
      ...overview,
      activeDocument: {
        ...overview.activeDocument,
        blocks: overview.activeDocument.blocks?.map(block => ({
          ...block,
          extracted: block.candidate ? this.missionOverlay.isExtracted(docId, block.id) : undefined,
        })),
      },
    };
  }
}

@QueryHandler(ReadDashboardDeadlinesQuery)
export class ReadDashboardDeadlinesHandler implements IQueryHandler<ReadDashboardDeadlinesQuery> {
  constructor(
    @Inject(READ_WORKSPACE_DASHBOARD_DEADLINES)
    private readonly readDashboardDeadlines: ReadWorkspaceDashboardDeadlines,
  ) {}
  async execute(query: ReadDashboardDeadlinesQuery) {
    return mapUseCaseError(() => this.readDashboardDeadlines.conduct({ teamId: query.teamId }));
  }
}

@QueryHandler(ReadRevisionQuery)
export class ReadRevisionHandler implements IQueryHandler<ReadRevisionQuery> {
  constructor(
    @Inject(READ_WORKSPACE_REVISION)
    private readonly readWorkspaceRevision: ReadWorkspaceRevision,
  ) {}
  async execute(query: ReadRevisionQuery) {
    return mapUseCaseError(() =>
      this.readWorkspaceRevision.conduct({
        teamId: query.teamId,
        allowedProjectIds: query.allowedProjectIds,
      }),
    );
  }
}

@QueryHandler(ReadWorkspaceDiagnosticsQuery)
export class ReadWorkspaceDiagnosticsHandler implements IQueryHandler<ReadWorkspaceDiagnosticsQuery> {
  constructor(
    @Inject(READ_WORKSPACE_DIAGNOSTICS)
    private readonly readWorkspaceDiagnostics: ReadWorkspaceDiagnostics,
  ) {}
  async execute(query: ReadWorkspaceDiagnosticsQuery) {
    return mapUseCaseError(() => this.readWorkspaceDiagnostics.conduct({ teamId: query.teamId }));
  }
}

export const workspaceDocumentQueryHandlers = [
  ReadWorkspaceDataHandler,
  ReadDashboardOverviewHandler,
  ReadDashboardDeadlinesHandler,
  ReadRevisionHandler,
  ReadWorkspaceDiagnosticsHandler,
];
