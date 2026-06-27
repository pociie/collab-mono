import { Inject, HttpException, HttpStatus } from '@nestjs/common';
import { QueryHandler, type IQueryHandler } from '@nestjs/cqrs';
import {
  createGoalWorkspace,
  createMissionGoalsWorkspace,
  type GoalWorkspaceCache,
} from '@collab/feature-workspace-model/engine';
import type {
  GoalWorkspaceSummaryDto,
  MissionWorkspaceSummaryDto,
} from '@collab/workspace-contracts';
import { PreparedGraphService } from '../../prepared-graph.service.js';
import { MissionOverlayService } from '../../store/mission-overlay.service.js';
import { WorkspaceReadRepository } from '../../store/workspace-read.repository.js';
import { WORKSPACE_CACHE } from '../../providers/workspace.tokens.js';
import {
  ReadDashboardDeadlinesQuery,
  ReadDashboardOverviewQuery,
  ReadGoalWorkspaceQuery,
  ReadMissionGoalsWorkspaceQuery,
  ReadMissionSummaryQuery,
  ReadRevisionQuery,
  ReadWorkspaceDataQuery,
  ReadWorkspaceDiagnosticsQuery,
  ReadWorkspaceHealthQuery,
  ReadWorkspaceStorageStatusQuery,
} from '../queries/workspace.queries.js';

@QueryHandler(ReadWorkspaceStorageStatusQuery)
export class ReadWorkspaceStorageStatusHandler implements IQueryHandler<ReadWorkspaceStorageStatusQuery> {
  constructor(private readonly repository: WorkspaceReadRepository) {}
  async execute() {
    return this.repository.status;
  }
}

@QueryHandler(ReadWorkspaceDataQuery)
export class ReadWorkspaceDataHandler implements IQueryHandler<ReadWorkspaceDataQuery> {
  constructor(
    private readonly repository: WorkspaceReadRepository,
    private readonly missionOverlay: MissionOverlayService,
  ) {}
  async execute(query: ReadWorkspaceDataQuery) {
    await this.repository.ensureFresh();
    const data = this.repository.findWorkspaceData(query.teamId, query.projectId);
    if (this.repository.status.error && data.missions.length === 0) {
      throw new HttpException(this.repository.status.error, HttpStatus.SERVICE_UNAVAILABLE);
    }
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
    private readonly repository: WorkspaceReadRepository,
    private readonly missionOverlay: MissionOverlayService,
  ) {}
  async execute(query: ReadDashboardOverviewQuery) {
    await this.repository.ensureFresh();
    const overview = this.repository.findDashboardOverview(query.teamId, query.activeDocId);
    if (!overview) {
      if (this.repository.status.error) {
        throw new HttpException(this.repository.status.error, HttpStatus.SERVICE_UNAVAILABLE);
      }
      throw new HttpException('workspace dashboard not found', HttpStatus.NOT_FOUND);
    }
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
  constructor(private readonly repository: WorkspaceReadRepository) {}
  async execute(query: ReadDashboardDeadlinesQuery) {
    await this.repository.ensureFresh();
    const deadlines = this.repository.findDashboardDeadlines(query.teamId);
    if (!deadlines) {
      if (this.repository.status.error) {
        throw new HttpException(this.repository.status.error, HttpStatus.SERVICE_UNAVAILABLE);
      }
      throw new HttpException('deadline data not found', HttpStatus.NOT_FOUND);
    }
    return deadlines;
  }
}

@QueryHandler(ReadGoalWorkspaceQuery)
export class ReadGoalWorkspaceHandler implements IQueryHandler<ReadGoalWorkspaceQuery> {
  constructor(
    private readonly preparedGraph: PreparedGraphService,
    @Inject(WORKSPACE_CACHE) private readonly cache: GoalWorkspaceCache,
  ) {}
  async execute(query: ReadGoalWorkspaceQuery) {
    if (!this.preparedGraph.isReady()) {
      throw new HttpException('Document graph not initialized', HttpStatus.SERVICE_UNAVAILABLE);
    }
    return createGoalWorkspace({
      prepared: this.preparedGraph.get(),
      missionId: query.missionId,
      goalId: query.goalId,
      cache: this.cache,
    });
  }
}

@QueryHandler(ReadMissionGoalsWorkspaceQuery)
export class ReadMissionGoalsWorkspaceHandler implements IQueryHandler<ReadMissionGoalsWorkspaceQuery> {
  constructor(
    private readonly preparedGraph: PreparedGraphService,
    @Inject(WORKSPACE_CACHE) private readonly cache: GoalWorkspaceCache,
  ) {}
  async execute(query: ReadMissionGoalsWorkspaceQuery) {
    if (!this.preparedGraph.isReady()) {
      throw new HttpException('Document graph not initialized', HttpStatus.SERVICE_UNAVAILABLE);
    }
    return createMissionGoalsWorkspace({
      prepared: this.preparedGraph.get(),
      missionId: query.missionId,
      cache: this.cache,
    });
  }
}

@QueryHandler(ReadMissionSummaryQuery)
export class ReadMissionSummaryHandler implements IQueryHandler<ReadMissionSummaryQuery> {
  constructor(
    private readonly repository: WorkspaceReadRepository,
    private readonly preparedGraph: PreparedGraphService,
    @Inject(WORKSPACE_CACHE) private readonly cache: GoalWorkspaceCache,
  ) {}
  async execute(query: ReadMissionSummaryQuery): Promise<MissionWorkspaceSummaryDto> {
    await this.repository.ensureFresh();
    const storedSummary = this.repository.findMissionSummary(query.missionId);
    if (storedSummary) return storedSummary;
    if (this.repository.status.error) {
      throw new HttpException(this.repository.status.error, HttpStatus.SERVICE_UNAVAILABLE);
    }
    if (!this.preparedGraph.isReady()) {
      throw new HttpException('Document graph not initialized', HttpStatus.SERVICE_UNAVAILABLE);
    }

    const workspace = createMissionGoalsWorkspace({
      prepared: this.preparedGraph.get(),
      missionId: query.missionId,
      cache: this.cache,
    });
    return {
      missionId: workspace.missionId,
      goals: workspace.goals.map(
        (goal): GoalWorkspaceSummaryDto => ({
          id: goal.id,
          missionId: goal.missionId,
          title: goal.title,
          category: goal.category,
          owner: goal.owner,
          order: goal.order,
          status: goal.status,
          progress: goal.progress,
          pendingAdjustmentCount: goal.summary.pendingAdjustmentCount,
          outputCount: goal.summary.outputCount,
        }),
      ),
    };
  }
}

@QueryHandler(ReadWorkspaceHealthQuery)
export class ReadWorkspaceHealthHandler implements IQueryHandler<ReadWorkspaceHealthQuery> {
  constructor(private readonly preparedGraph: PreparedGraphService) {}
  async execute() {
    return { ok: true, graphReady: this.preparedGraph.isReady() };
  }
}

@QueryHandler(ReadRevisionQuery)
export class ReadRevisionHandler implements IQueryHandler<ReadRevisionQuery> {
  constructor(private readonly repository: WorkspaceReadRepository) {}
  async execute() {
    await this.repository.ensureFresh();
    const { revision, lastSyncedAt } = this.repository.status;
    return { revision, syncedAt: lastSyncedAt };
  }
}

@QueryHandler(ReadWorkspaceDiagnosticsQuery)
export class ReadWorkspaceDiagnosticsHandler implements IQueryHandler<ReadWorkspaceDiagnosticsQuery> {
  constructor(private readonly repository: WorkspaceReadRepository) {}
  async execute(query: ReadWorkspaceDiagnosticsQuery) {
    await this.repository.ensureFresh();
    const status = this.repository.status;
    const data = this.repository.findWorkspaceData(query.teamId ?? '', undefined);
    const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

    return {
      adapter: status.current,
      revision: status.revision,
      totalDocs: status.documentCount,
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
