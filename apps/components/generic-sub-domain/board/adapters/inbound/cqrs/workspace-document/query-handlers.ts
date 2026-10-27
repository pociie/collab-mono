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
    const extractedMissions = this.missionOverlay
      .getExtractedMissions()
      .filter(
        mission =>
          mission.teamId === query.teamId &&
          (query.projectId === undefined || mission.projectId === query.projectId) &&
          (query.allowedProjectIds === undefined ||
            query.allowedProjectIds.includes(mission.projectId)),
      );
    const sourceMissionKeys = new Set(
      data.missions.flatMap(mission =>
        mission.goals.map(goal => `${mission.fromDocId ?? ''}\u0000${goal.title.trim()}`),
      ),
    );
    const novelExtractedMissions = extractedMissions.filter(
      mission =>
        !mission.goals.some(goal =>
          sourceMissionKeys.has(`${mission.fromDocId ?? ''}\u0000${goal.title.trim()}`),
        ),
    );
    const extractionVersion = this.missionOverlay.getExtractionVersion();
    return {
      ...data,
      revision:
        extractionVersion > 0 ? `${data.revision}:extraction-${extractionVersion}` : data.revision,
      documents: data.documents.map(document => {
        const candidateAnchorIds = document.candidateAnchorIds.filter(
          anchorId => !this.missionOverlay.isExtracted(document.id, anchorId),
        );
        return {
          ...document,
          candidateCount: candidateAnchorIds.length,
          candidateAnchorIds,
        };
      }),
      missions: [...data.missions, ...novelExtractedMissions].map(mission => ({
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
    const blocks = overview.activeDocument.blocks?.map(block => ({
      ...block,
      extracted: block.candidate ? this.missionOverlay.isExtracted(docId, block.id) : undefined,
    }));
    const candidateAnchorIds =
      blocks?.filter(block => block.candidate && !block.extracted).map(block => block.id) ?? [];
    return {
      ...overview,
      activeDocument: {
        ...overview.activeDocument,
        candidateCount: candidateAnchorIds.length,
        candidateAnchorIds,
        blocks,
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
