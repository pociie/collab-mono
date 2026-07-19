import 'reflect-metadata';
import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  HttpCode,
  HttpException,
  HttpStatus,
  Inject,
} from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import type {
  GoalWorkspace,
  MissionGoalsWorkspace,
} from '@collab/feature-workspace-model/read-model';
import type {
  MissionWorkspaceSummaryDto,
  WorkspaceDashboardOverviewDto,
  WorkspaceDashboardDeadlinesDto,
  WorkspaceDataDto,
} from '@collab/app-board';
import type {
  CreateWorkspaceDocumentInput,
  CreateWorkspaceDocumentResult,
} from '@collab/app-board';
import {
  CreateWorkspaceDocumentCommand,
  ReadDashboardDeadlinesQuery,
  ReadDashboardOverviewQuery,
  ReadRevisionQuery,
  ReadWorkspaceDataQuery,
  ReadWorkspaceDiagnosticsQuery,
} from '../cqrs/workspace-document/index.js';
import {
  ReadGoalWorkspaceQuery,
  ReadMissionGoalsWorkspaceQuery,
  ReadMissionSummaryQuery,
} from '../cqrs/goal-workspace/index.js';
import { ReadWorkspaceHealthQuery } from '../cqrs/document-graph-runtime/index.js';

function isIsoDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

@Controller('workspace')
export class WorkspaceController {
  constructor(
    @Inject(CommandBus)
    private readonly commandBus: CommandBus,
    @Inject(QueryBus)
    private readonly queryBus: QueryBus,
  ) {}

  @Get('workspace-data')
  async getWorkspaceData(
    @Query('teamId') teamId: string,
    @Query('projectId') projectId?: string,
  ): Promise<WorkspaceDataDto> {
    if (!teamId) {
      throw new HttpException('teamId is required', HttpStatus.BAD_REQUEST);
    }
    return this.queryBus.execute<ReadWorkspaceDataQuery, WorkspaceDataDto>(
      new ReadWorkspaceDataQuery(teamId, projectId),
    );
  }

  @Post('documents')
  async createDocument(
    @Body() body: Partial<CreateWorkspaceDocumentInput>,
  ): Promise<CreateWorkspaceDocumentResult> {
    const required: Array<keyof CreateWorkspaceDocumentInput> = [
      'teamId',
      'projectId',
      'workAreaId',
      'title',
      'dueDate',
      'markdown',
    ];
    for (const key of required) {
      const value = body[key];
      if (typeof value !== 'string' || value.trim().length === 0) {
        throw new HttpException(`${key} is required`, HttpStatus.BAD_REQUEST);
      }
    }
    if (!isIsoDate(body.dueDate!)) {
      throw new HttpException('dueDate must be YYYY-MM-DD', HttpStatus.BAD_REQUEST);
    }

    try {
      return await this.commandBus.execute<
        CreateWorkspaceDocumentCommand,
        CreateWorkspaceDocumentResult
      >(
        new CreateWorkspaceDocumentCommand({
          teamId: body.teamId!.trim(),
          projectId: body.projectId!.trim(),
          workAreaId: body.workAreaId!.trim(),
          title: body.title!.trim(),
          dueDate: body.dueDate!.trim(),
          markdown: body.markdown!,
        }),
      );
    } catch (error) {
      throw new HttpException(
        error instanceof Error ? error.message : String(error),
        HttpStatus.BAD_REQUEST,
      );
    }
  }

  @Get('dashboard-overview')
  async getDashboardOverview(
    @Query('teamId') teamId: string,
    @Query('activeDocId') activeDocId?: string,
  ): Promise<WorkspaceDashboardOverviewDto> {
    if (!teamId) {
      throw new HttpException('teamId is required', HttpStatus.BAD_REQUEST);
    }
    return this.queryBus.execute<ReadDashboardOverviewQuery, WorkspaceDashboardOverviewDto>(
      new ReadDashboardOverviewQuery(teamId, activeDocId),
    );
  }

  @Get('dashboard-deadlines')
  async getDashboardDeadlines(
    @Query('teamId') teamId: string,
  ): Promise<WorkspaceDashboardDeadlinesDto> {
    if (!teamId) {
      throw new HttpException('teamId is required', HttpStatus.BAD_REQUEST);
    }
    return this.queryBus.execute<ReadDashboardDeadlinesQuery, WorkspaceDashboardDeadlinesDto>(
      new ReadDashboardDeadlinesQuery(teamId),
    );
  }

  @Get('goal')
  async getGoalWorkspace(
    @Query('missionId') missionId: string,
    @Query('goalId') goalId: string,
  ): Promise<GoalWorkspace> {
    if (!missionId || !goalId) {
      throw new HttpException('missionId and goalId are required', HttpStatus.BAD_REQUEST);
    }
    return this.queryBus.execute<ReadGoalWorkspaceQuery, GoalWorkspace>(
      new ReadGoalWorkspaceQuery(missionId, goalId),
    );
  }

  @Get('mission')
  async getMissionGoalsWorkspace(
    @Query('missionId') missionId: string,
  ): Promise<MissionGoalsWorkspace> {
    if (!missionId) {
      throw new HttpException('missionId is required', HttpStatus.BAD_REQUEST);
    }
    return this.queryBus.execute<ReadMissionGoalsWorkspaceQuery, MissionGoalsWorkspace>(
      new ReadMissionGoalsWorkspaceQuery(missionId),
    );
  }

  @Get('mission-summary')
  async getMissionWorkspaceSummary(
    @Query('missionId') missionId: string,
  ): Promise<MissionWorkspaceSummaryDto> {
    if (!missionId) {
      throw new HttpException('missionId is required', HttpStatus.BAD_REQUEST);
    }

    return this.queryBus.execute<ReadMissionSummaryQuery, MissionWorkspaceSummaryDto>(
      new ReadMissionSummaryQuery(missionId),
    );
  }

  @Get('revision')
  async getRevision(
    @Query('teamId') _teamId?: string,
  ): Promise<{ revision: string; syncedAt?: string }> {
    return this.queryBus.execute<ReadRevisionQuery, { revision: string; syncedAt?: string }>(
      new ReadRevisionQuery(),
    );
  }

  @Get('health')
  @HttpCode(200)
  health(): Promise<{ ok: boolean; graphReady: boolean }> {
    return this.queryBus.execute<ReadWorkspaceHealthQuery, { ok: boolean; graphReady: boolean }>(
      new ReadWorkspaceHealthQuery(),
    );
  }

  /**
   * Diagnostic endpoint — NOT for production use.
   * Returns a summary of the in-memory snapshot to aid debugging adapter issues.
   * Access via: GET /workspace/diagnostics?teamId=product
   */
  @Get('diagnostics')
  async getDiagnostics(@Query('teamId') teamId?: string): Promise<{
    adapter: string;
    revision: string;
    totalDocs: number;
    error?: string;
    docs: Array<{
      id: string;
      title: string;
      teamId: string;
      projectId: string;
      workAreaId: string;
      dueDateRaw: string;
      dueDateValid: boolean;
    }>;
  }> {
    return this.queryBus.execute(new ReadWorkspaceDiagnosticsQuery(teamId));
  }
}
