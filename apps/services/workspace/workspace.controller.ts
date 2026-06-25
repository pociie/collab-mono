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
import {
  createGoalWorkspace,
  createMissionGoalsWorkspace,
  GoalWorkspaceCache,
} from '@collab/feature-workspace/engine';
import type { GoalWorkspace, MissionGoalsWorkspace } from '@collab/feature-workspace';
import type {
  GoalWorkspaceSummaryDto,
  MissionWorkspaceSummaryDto,
  WorkspaceDashboardOverviewDto,
  WorkspaceDashboardDeadlinesDto,
  WorkspaceDataDto,
  CreateWorkspaceDocumentInput,
  CreateWorkspaceDocumentResult,
} from '@collab/service-workspace';
import { PreparedGraphService } from './prepared-graph.service.js';
import { WorkspaceReadRepository } from './store/workspace-read.repository.js';
import { MissionOverlayService } from './store/mission-overlay.service.js';

function isIsoDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

@Controller('workspace')
export class WorkspaceController {
  constructor(
    private readonly preparedGraph: PreparedGraphService,
    @Inject('WORKSPACE_CACHE') private readonly cache: GoalWorkspaceCache,
    private readonly reads: WorkspaceReadRepository,
    private readonly missionOverlay: MissionOverlayService,
  ) {}

  @Get('workspace-data')
  async getWorkspaceData(
    @Query('teamId') teamId: string,
    @Query('projectId') projectId?: string,
  ): Promise<WorkspaceDataDto> {
    if (!teamId) {
      throw new HttpException('teamId is required', HttpStatus.BAD_REQUEST);
    }
    await this.reads.ensureFresh();
    const data = this.reads.findWorkspaceData(teamId, projectId);
    if (this.reads.status.error && data.missions.length === 0) {
      throw new HttpException(this.reads.status.error, HttpStatus.SERVICE_UNAVAILABLE);
    }
    return {
      ...data,
      missions: data.missions.map(m => ({
        ...m,
        reportId: this.missionOverlay.getReportId(m.id),
        goals: this.missionOverlay.applyToGoals(m.goals),
      })),
    };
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
      return await this.reads.createDocument({
        teamId: body.teamId!.trim(),
        projectId: body.projectId!.trim(),
        workAreaId: body.workAreaId!.trim(),
        title: body.title!.trim(),
        dueDate: body.dueDate!.trim(),
        markdown: body.markdown!,
      });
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
    await this.reads.ensureFresh();
    const overview = this.reads.findDashboardOverview(teamId, activeDocId);
    if (!overview) {
      if (this.reads.status.error) {
        throw new HttpException(this.reads.status.error, HttpStatus.SERVICE_UNAVAILABLE);
      }
      throw new HttpException('workspace dashboard not found', HttpStatus.NOT_FOUND);
    }
    const docId = overview.activeDocument.id;
    return {
      ...overview,
      activeDocument: {
        ...overview.activeDocument,
        blocks: overview.activeDocument.blocks?.map(b => ({
          ...b,
          extracted: b.candidate ? this.missionOverlay.isExtracted(docId, b.id) : undefined,
        })),
      },
    };
  }

  @Get('dashboard-deadlines')
  async getDashboardDeadlines(
    @Query('teamId') teamId: string,
  ): Promise<WorkspaceDashboardDeadlinesDto> {
    if (!teamId) {
      throw new HttpException('teamId is required', HttpStatus.BAD_REQUEST);
    }
    await this.reads.ensureFresh();
    const deadlines = this.reads.findDashboardDeadlines(teamId);
    if (!deadlines) {
      if (this.reads.status.error) {
        throw new HttpException(this.reads.status.error, HttpStatus.SERVICE_UNAVAILABLE);
      }
      throw new HttpException('deadline data not found', HttpStatus.NOT_FOUND);
    }
    return deadlines;
  }

  @Get('goal')
  getGoalWorkspace(
    @Query('missionId') missionId: string,
    @Query('goalId') goalId: string,
  ): GoalWorkspace {
    if (!missionId || !goalId) {
      throw new HttpException('missionId and goalId are required', HttpStatus.BAD_REQUEST);
    }
    if (!this.preparedGraph.isReady()) {
      throw new HttpException('Document graph not initialized', HttpStatus.SERVICE_UNAVAILABLE);
    }
    return createGoalWorkspace({
      prepared: this.preparedGraph.get(),
      missionId,
      goalId,
      cache: this.cache,
    });
  }

  @Get('mission')
  getMissionGoalsWorkspace(@Query('missionId') missionId: string): MissionGoalsWorkspace {
    if (!missionId) {
      throw new HttpException('missionId is required', HttpStatus.BAD_REQUEST);
    }
    if (!this.preparedGraph.isReady()) {
      throw new HttpException('Document graph not initialized', HttpStatus.SERVICE_UNAVAILABLE);
    }
    return createMissionGoalsWorkspace({
      prepared: this.preparedGraph.get(),
      missionId,
      cache: this.cache,
    });
  }

  @Get('mission-summary')
  async getMissionWorkspaceSummary(
    @Query('missionId') missionId: string,
  ): Promise<MissionWorkspaceSummaryDto> {
    if (!missionId) {
      throw new HttpException('missionId is required', HttpStatus.BAD_REQUEST);
    }

    await this.reads.ensureFresh();
    const storedSummary = this.reads.findMissionSummary(missionId);
    if (storedSummary) return storedSummary;
    if (this.reads.status.error) {
      throw new HttpException(this.reads.status.error, HttpStatus.SERVICE_UNAVAILABLE);
    }

    const workspace = this.getMissionGoalsWorkspace(missionId);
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

  @Get('revision')
  async getRevision(
    @Query('teamId') _teamId?: string,
  ): Promise<{ revision: string; syncedAt?: string }> {
    await this.reads.ensureFresh();
    const { revision, lastSyncedAt } = this.reads.status;
    return { revision, syncedAt: lastSyncedAt };
  }

  @Get('health')
  @HttpCode(200)
  health(): { ok: boolean; graphReady: boolean } {
    return { ok: true, graphReady: this.preparedGraph.isReady() };
  }

  /**
   * Diagnostic endpoint — NOT for production use.
   * Returns a summary of the in-memory snapshot to aid debugging adapter issues.
   * Access via: GET /workspace/diagnostics?teamId=product
   */
  @Get('diagnostics')
  async getDiagnostics(
    @Query('teamId') teamId?: string,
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
    await this.reads.ensureFresh();
    const status = this.reads.status;
    const data = this.reads.findWorkspaceData(teamId ?? '', undefined);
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
