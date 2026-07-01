import { Inject, HttpException, HttpStatus } from '@nestjs/common';
import { QueryHandler, type IQueryHandler } from '@nestjs/cqrs';
import {
  createGoalWorkspaceReadModel,
  createMissionGoalsReadModel,
  type GoalWorkspaceCache,
} from '@collab/feature-workspace-model/composition';
import type {
  GoalWorkspaceSummaryDto,
  MissionWorkspaceSummaryDto,
} from '@collab/app-workspace-api';
import {
  WORKSPACE_CACHE,
  WORKSPACE_PREPARED_GRAPH,
  type WorkspacePreparedGraph,
} from '../../../../composition/runtime/workspace-runtime.tokens.js';
import {
  READ_STORED_MISSION_SUMMARY,
  type ReadStoredMissionSummary,
} from '../../../../composition/workspace-read-model/workspace-read-model.tokens.js';
import {
  ReadGoalWorkspaceQuery,
  ReadMissionGoalsWorkspaceQuery,
  ReadMissionSummaryQuery,
} from './queries.js';
import { mapUseCaseError } from '../use-case-error.mapper.js';

@QueryHandler(ReadGoalWorkspaceQuery)
export class ReadGoalWorkspaceHandler implements IQueryHandler<ReadGoalWorkspaceQuery> {
  constructor(
    @Inject(WORKSPACE_PREPARED_GRAPH)
    private readonly preparedGraph: WorkspacePreparedGraph,
    @Inject(WORKSPACE_CACHE) private readonly cache: GoalWorkspaceCache,
  ) {}
  async execute(query: ReadGoalWorkspaceQuery) {
    if (!this.preparedGraph.isReady()) {
      throw new HttpException('Document graph not initialized', HttpStatus.SERVICE_UNAVAILABLE);
    }
    return createGoalWorkspaceReadModel({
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
    @Inject(WORKSPACE_PREPARED_GRAPH)
    private readonly preparedGraph: WorkspacePreparedGraph,
    @Inject(WORKSPACE_CACHE) private readonly cache: GoalWorkspaceCache,
  ) {}
  async execute(query: ReadMissionGoalsWorkspaceQuery) {
    if (!this.preparedGraph.isReady()) {
      throw new HttpException('Document graph not initialized', HttpStatus.SERVICE_UNAVAILABLE);
    }
    return createMissionGoalsReadModel({
      prepared: this.preparedGraph.get(),
      missionId: query.missionId,
      cache: this.cache,
    });
  }
}

@QueryHandler(ReadMissionSummaryQuery)
export class ReadMissionSummaryHandler implements IQueryHandler<ReadMissionSummaryQuery> {
  constructor(
    @Inject(READ_STORED_MISSION_SUMMARY)
    private readonly readStoredMissionSummary: ReadStoredMissionSummary,
    @Inject(WORKSPACE_PREPARED_GRAPH)
    private readonly preparedGraph: WorkspacePreparedGraph,
    @Inject(WORKSPACE_CACHE) private readonly cache: GoalWorkspaceCache,
  ) {}
  async execute(query: ReadMissionSummaryQuery): Promise<MissionWorkspaceSummaryDto> {
    const storedSummary = await mapUseCaseError(() =>
      this.readStoredMissionSummary.conduct({
        missionId: query.missionId,
      }),
    );
    if (storedSummary) return storedSummary;
    if (!this.preparedGraph.isReady()) {
      throw new HttpException('Document graph not initialized', HttpStatus.SERVICE_UNAVAILABLE);
    }

    const workspace = createMissionGoalsReadModel({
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

export const goalWorkspaceQueryHandlers = [
  ReadGoalWorkspaceHandler,
  ReadMissionGoalsWorkspaceHandler,
  ReadMissionSummaryHandler,
];
