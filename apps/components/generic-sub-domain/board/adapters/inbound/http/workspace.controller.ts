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
  Req,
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
import { BoardAuthorizationService } from './security/board-authorization.service.js';
import type { BoardSecurityHttpRequest } from './security/board-http-authority.js';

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
    @Inject(BoardAuthorizationService)
    private readonly authorization: BoardAuthorizationService,
  ) {}

  @Get('workspace-data')
  async getWorkspaceData(
    @Query('teamId') teamId: string,
    @Query('projectId') projectId?: string,
    @Req() request?: BoardSecurityHttpRequest,
  ): Promise<WorkspaceDataDto> {
    const authority = await this.authorization.resolve(requiredRequest(request));
    const access = this.authorization.requireScope(authority, { teamId, projectId }, 'read');
    const data = await this.queryBus.execute<ReadWorkspaceDataQuery, WorkspaceDataDto>(
      new ReadWorkspaceDataQuery(teamId, projectId, access.membership.projectIds),
    );
    const allowedProjects = new Set(access.membership.projectIds);
    return {
      ...data,
      documents: data.documents.filter(document => allowedProjects.has(document.projectId)),
      missions: data.missions.filter(mission => allowedProjects.has(mission.projectId)),
    };
  }

  @Post('documents')
  async createDocument(
    @Body() body: Partial<CreateWorkspaceDocumentInput>,
    @Req() request?: BoardSecurityHttpRequest,
  ): Promise<CreateWorkspaceDocumentResult> {
    const securityRequest = requiredRequest(request);
    const authority = await this.authorization.resolveMutation(securityRequest);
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

    const access = this.authorization.requireScope(
      authority,
      { teamId: body.teamId!.trim(), projectId: body.projectId!.trim() },
      'write',
    );
    await this.authorization.requireWorkArea(
      access,
      body.projectId!.trim(),
      body.workAreaId!.trim(),
    );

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
    @Req() request?: BoardSecurityHttpRequest,
  ): Promise<WorkspaceDashboardOverviewDto> {
    const authority = await this.authorization.resolve(requiredRequest(request));
    const access = this.authorization.requireScope(authority, { teamId }, 'read');
    if (activeDocId) {
      const activeDocument = await this.authorization.requireResolvedScope(
        authority,
        { kind: 'document', documentId: activeDocId },
        'read',
      );
      if (activeDocument.scope.teamId !== teamId) {
        throw new HttpException({ code: 'resource.not-found' }, HttpStatus.NOT_FOUND);
      }
    }
    return this.queryBus.execute<ReadDashboardOverviewQuery, WorkspaceDashboardOverviewDto>(
      new ReadDashboardOverviewQuery(teamId, activeDocId, access.membership.projectIds),
    );
  }

  @Get('dashboard-deadlines')
  async getDashboardDeadlines(
    @Query('teamId') teamId: string,
    @Req() request?: BoardSecurityHttpRequest,
  ): Promise<WorkspaceDashboardDeadlinesDto> {
    const authority = await this.authorization.resolve(requiredRequest(request));
    const access = this.authorization.requireScope(authority, { teamId }, 'read');
    const deadlines = await this.queryBus.execute<
      ReadDashboardDeadlinesQuery,
      WorkspaceDashboardDeadlinesDto
    >(new ReadDashboardDeadlinesQuery(teamId));
    const allowedMissions = await this.authorization.missionIdsFor(access);
    return {
      ...deadlines,
      missions: deadlines.missions.filter(mission => allowedMissions.has(mission.id)),
    };
  }

  @Get('goal')
  async getGoalWorkspace(
    @Query('missionId') missionId: string,
    @Query('goalId') goalId: string,
    @Req() request?: BoardSecurityHttpRequest,
  ): Promise<GoalWorkspace> {
    const authority = await this.authorization.resolve(requiredRequest(request));
    const missionAccess = await this.authorization.requireResolvedScope(
      authority,
      { kind: 'mission', missionId },
      'read',
    );
    const goalAccess = await this.authorization.requireResolvedScope(
      authority,
      { kind: 'goal', goalId },
      'read',
    );
    if (
      missionAccess.scope.teamId !== goalAccess.scope.teamId ||
      missionAccess.scope.projectId !== goalAccess.scope.projectId
    ) {
      throw new HttpException({ code: 'resource.not-found' }, HttpStatus.NOT_FOUND);
    }
    return this.queryBus.execute<ReadGoalWorkspaceQuery, GoalWorkspace>(
      new ReadGoalWorkspaceQuery(missionId, goalId),
    );
  }

  @Get('mission')
  async getMissionGoalsWorkspace(
    @Query('missionId') missionId: string,
    @Req() request?: BoardSecurityHttpRequest,
  ): Promise<MissionGoalsWorkspace> {
    const authority = await this.authorization.resolve(requiredRequest(request));
    await this.authorization.requireResolvedScope(
      authority,
      { kind: 'mission', missionId },
      'read',
    );
    return this.queryBus.execute<ReadMissionGoalsWorkspaceQuery, MissionGoalsWorkspace>(
      new ReadMissionGoalsWorkspaceQuery(missionId),
    );
  }

  @Get('mission-summary')
  async getMissionWorkspaceSummary(
    @Query('missionId') missionId: string,
    @Req() request?: BoardSecurityHttpRequest,
  ): Promise<MissionWorkspaceSummaryDto> {
    const authority = await this.authorization.resolve(requiredRequest(request));
    await this.authorization.requireResolvedScope(
      authority,
      { kind: 'mission', missionId },
      'read',
    );
    return this.queryBus.execute<ReadMissionSummaryQuery, MissionWorkspaceSummaryDto>(
      new ReadMissionSummaryQuery(missionId),
    );
  }

  @Get('revision')
  async getRevision(
    @Query('teamId') teamId?: string,
    @Req() request?: BoardSecurityHttpRequest,
  ): Promise<{ revision: string; syncedAt?: string }> {
    const authority = await this.authorization.resolve(requiredRequest(request));
    const access = this.authorization.requireScope(authority, { teamId: teamId ?? '' }, 'read');
    return this.queryBus.execute<ReadRevisionQuery, { revision: string; syncedAt?: string }>(
      new ReadRevisionQuery(teamId ?? '', access.membership.projectIds),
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
  async getDiagnostics(
    @Query('teamId') teamId?: string,
    @Req() request?: BoardSecurityHttpRequest,
  ): Promise<{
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
    const authority = await this.authorization.resolve(requiredRequest(request));
    this.authorization.requireDiagnosticsReader(authority);
    return this.queryBus.execute(new ReadWorkspaceDiagnosticsQuery(teamId));
  }
}

function requiredRequest(request: BoardSecurityHttpRequest | undefined): BoardSecurityHttpRequest {
  return request ?? { headers: {} };
}
