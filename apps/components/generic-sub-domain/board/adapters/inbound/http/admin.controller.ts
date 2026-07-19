import 'reflect-metadata';
import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  HttpCode,
  HttpException,
  HttpStatus,
  Inject,
} from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import type { GoalStatusDto } from '@collab/app-board';
import type { StorageEndpointStatusDto, StorageTestResultDto } from '@collab/app-admin';
import type { WorkspacePreparedGraph } from '@collab/feature-workspace-model/composition';
import type { WorkspaceStorageAdapterKind as WorkspaceStorageAdapter } from '@collab/feature-workspace-model/inbound';
import {
  ConfigureWorkspaceStorageCommand,
  ReadWorkspaceStorageStatusQuery,
  ReloadWorkspaceStorageCommand,
  SetWorkspaceStorageCommand,
  TestWorkspaceStorageCommand,
} from '../cqrs/workspace-storage/index.js';
import {
  AssignMissionCommand,
  ConfirmMissionDeployCommand,
  ExtractMissionsCommand,
  SetMissionActiveCommand,
  UnassignMissionCommand,
  UpdateMissionGoalCommand,
} from '../cqrs/mission-workflow/index.js';
import {
  ClearPreparedGraphCommand,
  SetPreparedGraphCommand,
} from '../cqrs/document-graph-runtime/index.js';

function requireAdapter(adapter: unknown): WorkspaceStorageAdapter {
  if (adapter !== 'obsidian' && adapter !== 'notion') {
    throw new HttpException('adapter must be one of: obsidian, notion', HttpStatus.BAD_REQUEST);
  }
  return adapter;
}

interface ConfigureStorageBody {
  adapter: WorkspaceStorageAdapter;
  notionToken?: string;
  notionDocumentsDbId?: string;
  obsidianApiUrl?: string;
  obsidianApiKey?: string;
}

interface TestStorageBody {
  adapter: WorkspaceStorageAdapter;
  notionToken?: string;
  notionDocumentsDbId?: string;
  obsidianApiUrl?: string;
  obsidianApiKey?: string;
  areaIds?: string[];
}

interface AssignMissionBody {
  goalId: string;
  missionId: string;
  assigneeId: string;
}

interface UnassignMissionBody {
  goalId: string;
  missionId: string;
}

interface UpdateMissionGoalBody {
  goalId: string;
  missionId: string;
  status?: GoalStatusDto;
  progress?: number;
}

interface ExtractMissionsBody {
  documentId: string;
  projectId: string;
  sourceAnchorIds: string[];
  expectedRevision?: string;
}

interface ConfirmMissionDeployBody {
  missionId: string;
  reportId: string;
  title: string;
  confirmedAt: string;
  metadata: {
    document?: { id: string; title: string };
    mission: {
      id: string;
      title: string;
      teamName: string;
      assigneeId?: string;
      collaboratorIds: string[];
      reviewerIds: string[];
    };
    goals: Array<{
      id: string;
      title: string;
      category: string;
      agentKind?: string | null;
      status?: string;
      progress?: number;
    }>;
  };
}

@Controller('admin')
export class AdminController {
  constructor(
    @Inject(CommandBus)
    private readonly commandBus: CommandBus,
    @Inject(QueryBus)
    private readonly queryBus: QueryBus,
  ) {}

  @Get('storage')
  getStorage(): Promise<StorageEndpointStatusDto> {
    return this.queryBus.execute<ReadWorkspaceStorageStatusQuery, StorageEndpointStatusDto>(
      new ReadWorkspaceStorageStatusQuery(),
    );
  }

  @Post('storage')
  @HttpCode(200)
  async setStorage(
    @Body() body: { adapter?: WorkspaceStorageAdapter },
  ): Promise<StorageEndpointStatusDto> {
    const adapter = requireAdapter(body?.adapter);
    return this.commandBus.execute<SetWorkspaceStorageCommand, StorageEndpointStatusDto>(
      new SetWorkspaceStorageCommand(adapter),
    );
  }

  @Post('storage/configure')
  @HttpCode(200)
  async configureStorage(@Body() body: ConfigureStorageBody): Promise<StorageEndpointStatusDto> {
    requireAdapter(body?.adapter);
    return this.commandBus.execute<ConfigureWorkspaceStorageCommand, StorageEndpointStatusDto>(
      new ConfigureWorkspaceStorageCommand(body),
    );
  }

  @Post('storage/test')
  @HttpCode(200)
  async testStorage(@Body() body: TestStorageBody): Promise<StorageTestResultDto> {
    const adapter = requireAdapter(body?.adapter);
    const { notionToken, notionDocumentsDbId, obsidianApiUrl, obsidianApiKey, areaIds } =
      body ?? {};
    return this.commandBus.execute(
      new TestWorkspaceStorageCommand({
        adapter,
        notionToken,
        notionDocumentsDbId,
        obsidianApiUrl,
        obsidianApiKey,
        areaIds,
      }),
    );
  }

  @Post('storage/reload')
  @HttpCode(200)
  async reloadStorage(): Promise<
    StorageEndpointStatusDto & {
      manifestSync?: { synced: number; skipped: number; errors: number };
    }
  > {
    return this.commandBus.execute(new ReloadWorkspaceStorageCommand());
  }

  @Post('graph')
  @HttpCode(200)
  setGraph(@Body() body: WorkspacePreparedGraph): Promise<{ ok: boolean }> {
    if (!body || typeof body !== 'object') {
      throw new HttpException('Valid PreparedDocumentGraph body required', HttpStatus.BAD_REQUEST);
    }
    return this.commandBus.execute<SetPreparedGraphCommand, { ok: boolean }>(
      new SetPreparedGraphCommand(body),
    );
  }

  @Delete('graph')
  @HttpCode(200)
  clearGraph(): Promise<{ ok: boolean }> {
    return this.commandBus.execute<ClearPreparedGraphCommand, { ok: boolean }>(
      new ClearPreparedGraphCommand(),
    );
  }

  // ── Mission command endpoints ─────────────────────────────────────────────────

  @Post('mission/assign')
  @HttpCode(200)
  assignMission(@Body() body: AssignMissionBody): Promise<{ ok: boolean }> {
    if (!body?.goalId || !body?.assigneeId) {
      throw new HttpException('goalId and assigneeId are required', HttpStatus.BAD_REQUEST);
    }
    return this.commandBus.execute<AssignMissionCommand, { ok: boolean }>(
      new AssignMissionCommand({ goalId: body.goalId, assigneeId: body.assigneeId }),
    );
  }

  @Post('mission/unassign')
  @HttpCode(200)
  unassignMission(@Body() body: UnassignMissionBody): Promise<{ ok: boolean }> {
    if (!body?.goalId) {
      throw new HttpException('goalId is required', HttpStatus.BAD_REQUEST);
    }
    return this.commandBus.execute<UnassignMissionCommand, { ok: boolean }>(
      new UnassignMissionCommand({ goalId: body.goalId }),
    );
  }

  @Patch('mission/goal')
  @HttpCode(200)
  updateMissionGoal(@Body() body: UpdateMissionGoalBody): Promise<{ ok: boolean }> {
    if (!body?.goalId) {
      throw new HttpException('goalId is required', HttpStatus.BAD_REQUEST);
    }
    return this.commandBus.execute<UpdateMissionGoalCommand, { ok: boolean }>(
      new UpdateMissionGoalCommand({
        goalId: body.goalId,
        status: body.status,
        progress: body.progress,
      }),
    );
  }

  @Post('mission/extract')
  @HttpCode(200)
  extractMissions(
    @Body() body: ExtractMissionsBody,
  ): Promise<{ ok: boolean; extracted: string[]; skipped: string[] }> {
    if (
      !body?.documentId ||
      !Array.isArray(body?.sourceAnchorIds) ||
      body.sourceAnchorIds.length === 0
    ) {
      throw new HttpException(
        'documentId and sourceAnchorIds are required',
        HttpStatus.BAD_REQUEST,
      );
    }
    return this.commandBus.execute(
      new ExtractMissionsCommand({
        documentId: body.documentId,
        sourceAnchorIds: body.sourceAnchorIds,
      }),
    );
  }

  @Post('mission/set-active')
  @HttpCode(200)
  async setMissionActive(
    @Body() body: { missionId: string; documentId?: string },
  ): Promise<{ ok: boolean }> {
    if (!body?.missionId) {
      throw new HttpException('missionId is required', HttpStatus.BAD_REQUEST);
    }
    return this.commandBus.execute<SetMissionActiveCommand, { ok: boolean }>(
      new SetMissionActiveCommand({
        missionId: body.missionId,
        documentId: body.documentId,
      }),
    );
  }

  @Post('mission/confirm-deploy')
  @HttpCode(200)
  async confirmMissionDeploy(
    @Body() body: ConfirmMissionDeployBody,
  ): Promise<{ ok: boolean; confirmedAt: string }> {
    if (!body?.missionId) {
      throw new HttpException('missionId is required', HttpStatus.BAD_REQUEST);
    }
    return this.commandBus.execute<
      ConfirmMissionDeployCommand,
      { ok: boolean; confirmedAt: string }
    >(new ConfirmMissionDeployCommand(body));
  }
}
