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
  Req,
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
import type { RequestAuthority } from '@collab/app-admin/inbound';
import { BoardAuthorizationService } from './security/board-authorization.service.js';
import type { BoardSecurityHttpRequest } from './security/board-http-authority.js';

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
    @Inject(BoardAuthorizationService)
    private readonly authorization: BoardAuthorizationService,
  ) {}

  @Get('storage')
  async getStorage(@Req() request?: BoardSecurityHttpRequest): Promise<StorageEndpointStatusDto> {
    const authority = await this.readAuthority(request);
    this.authorization.requireStorageManager(authority);
    return this.queryBus.execute<ReadWorkspaceStorageStatusQuery, StorageEndpointStatusDto>(
      new ReadWorkspaceStorageStatusQuery(),
    );
  }

  @Post('storage')
  @HttpCode(200)
  async setStorage(
    @Body() body: { adapter?: WorkspaceStorageAdapter },
    @Req() request?: BoardSecurityHttpRequest,
  ): Promise<StorageEndpointStatusDto> {
    await this.storageMutationAuthority(request);
    const adapter = requireAdapter(body?.adapter);
    return this.commandBus.execute<SetWorkspaceStorageCommand, StorageEndpointStatusDto>(
      new SetWorkspaceStorageCommand(adapter),
    );
  }

  @Post('storage/configure')
  @HttpCode(200)
  async configureStorage(
    @Body() body: ConfigureStorageBody,
    @Req() request?: BoardSecurityHttpRequest,
  ): Promise<StorageEndpointStatusDto> {
    await this.storageMutationAuthority(request);
    requireAdapter(body?.adapter);
    return this.commandBus.execute<ConfigureWorkspaceStorageCommand, StorageEndpointStatusDto>(
      new ConfigureWorkspaceStorageCommand(body),
    );
  }

  @Post('storage/test')
  @HttpCode(200)
  async testStorage(
    @Body() body: TestStorageBody,
    @Req() request?: BoardSecurityHttpRequest,
  ): Promise<StorageTestResultDto> {
    await this.storageMutationAuthority(request);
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
  async reloadStorage(@Req() request?: BoardSecurityHttpRequest): Promise<
    StorageEndpointStatusDto & {
      manifestSync?: { synced: number; skipped: number; errors: number };
    }
  > {
    await this.storageMutationAuthority(request);
    return this.commandBus.execute(new ReloadWorkspaceStorageCommand());
  }

  @Post('graph')
  @HttpCode(200)
  async setGraph(
    @Body() body: WorkspacePreparedGraph,
    @Req() request?: BoardSecurityHttpRequest,
  ): Promise<{ ok: boolean }> {
    const authority = await this.mutationAuthority(request);
    this.authorization.requireGraphScope(authority, body, 'write');
    if (!body || typeof body !== 'object') {
      throw new HttpException('Valid PreparedDocumentGraph body required', HttpStatus.BAD_REQUEST);
    }
    return this.commandBus.execute<SetPreparedGraphCommand, { ok: boolean }>(
      new SetPreparedGraphCommand(body),
    );
  }

  @Delete('graph')
  @HttpCode(200)
  async clearGraph(@Req() request?: BoardSecurityHttpRequest): Promise<{ ok: boolean }> {
    const authority = await this.mutationAuthority(request);
    this.authorization.requireCurrentGraphScope(authority, 'write');
    return this.commandBus.execute<ClearPreparedGraphCommand, { ok: boolean }>(
      new ClearPreparedGraphCommand(),
    );
  }

  // ── Mission command endpoints ─────────────────────────────────────────────────

  @Post('mission/assign')
  @HttpCode(200)
  async assignMission(
    @Body() body: AssignMissionBody,
    @Req() request?: BoardSecurityHttpRequest,
  ): Promise<{ ok: boolean }> {
    const authority = await this.mutationAuthority(request);
    if (!body?.goalId || !body?.assigneeId) {
      throw new HttpException('goalId and assigneeId are required', HttpStatus.BAD_REQUEST);
    }
    const access = await this.authorization.requireResolvedScope(
      authority,
      { kind: 'goal', goalId: body.goalId },
      'write',
    );
    if (body.missionId) {
      await this.authorization.requireGoalMission(body.goalId, body.missionId);
    }
    if (body.assigneeId !== access.principalId) {
      throw new HttpException({ code: 'resource.not-found' }, HttpStatus.NOT_FOUND);
    }
    return this.commandBus.execute<AssignMissionCommand, { ok: boolean }>(
      new AssignMissionCommand({ goalId: body.goalId, assigneeId: body.assigneeId }),
    );
  }

  @Post('mission/unassign')
  @HttpCode(200)
  async unassignMission(
    @Body() body: UnassignMissionBody,
    @Req() request?: BoardSecurityHttpRequest,
  ): Promise<{ ok: boolean }> {
    const authority = await this.mutationAuthority(request);
    if (!body?.goalId) {
      throw new HttpException('goalId is required', HttpStatus.BAD_REQUEST);
    }
    await this.authorization.requireResolvedScope(
      authority,
      { kind: 'goal', goalId: body.goalId },
      'write',
    );
    if (body.missionId) {
      await this.authorization.requireGoalMission(body.goalId, body.missionId);
    }
    return this.commandBus.execute<UnassignMissionCommand, { ok: boolean }>(
      new UnassignMissionCommand({ goalId: body.goalId }),
    );
  }

  @Patch('mission/goal')
  @HttpCode(200)
  async updateMissionGoal(
    @Body() body: UpdateMissionGoalBody,
    @Req() request?: BoardSecurityHttpRequest,
  ): Promise<{ ok: boolean }> {
    const authority = await this.mutationAuthority(request);
    if (!body?.goalId) {
      throw new HttpException('goalId is required', HttpStatus.BAD_REQUEST);
    }
    await this.authorization.requireResolvedScope(
      authority,
      { kind: 'goal', goalId: body.goalId },
      'write',
    );
    if (body.missionId) {
      await this.authorization.requireGoalMission(body.goalId, body.missionId);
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
    @Req() request?: BoardSecurityHttpRequest,
  ): Promise<{ ok: boolean; extracted: string[]; skipped: string[] }> {
    return this.authorizedExtraction(body, request);
  }

  private async authorizedExtraction(
    body: ExtractMissionsBody,
    request?: BoardSecurityHttpRequest,
  ): Promise<{ ok: boolean; extracted: string[]; skipped: string[] }> {
    const authority = await this.mutationAuthority(request);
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
    const access = await this.authorization.requireResolvedScope(
      authority,
      { kind: 'document', documentId: body.documentId },
      'write',
    );
    if (body.projectId && body.projectId !== access.scope.projectId) {
      throw new HttpException({ code: 'resource.not-found' }, HttpStatus.NOT_FOUND);
    }
    return this.commandBus.execute(
      new ExtractMissionsCommand({
        documentId: body.documentId,
        teamId: access.scope.teamId,
        projectId: access.scope.projectId,
        sourceAnchorIds: body.sourceAnchorIds,
      }),
    );
  }

  @Post('mission/set-active')
  @HttpCode(200)
  async setMissionActive(
    @Body() body: { missionId: string; documentId?: string },
    @Req() request?: BoardSecurityHttpRequest,
  ): Promise<{ ok: boolean }> {
    const authority = await this.mutationAuthority(request);
    if (!body?.missionId) {
      throw new HttpException('missionId is required', HttpStatus.BAD_REQUEST);
    }
    const mission = await this.authorization.requireResolvedScope(
      authority,
      { kind: 'mission', missionId: body.missionId },
      'write',
    );
    if (body.documentId) {
      const document = await this.authorization.requireResolvedScope(
        authority,
        { kind: 'document', documentId: body.documentId },
        'write',
      );
      if (
        mission.scope.teamId !== document.scope.teamId ||
        mission.scope.projectId !== document.scope.projectId
      ) {
        throw new HttpException({ code: 'resource.not-found' }, HttpStatus.NOT_FOUND);
      }
      await this.authorization.requireMissionDocument(body.missionId, body.documentId);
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
    @Req() request?: BoardSecurityHttpRequest,
  ): Promise<{ ok: boolean; confirmedAt: string }> {
    const authority = await this.mutationAuthority(request);
    if (!body?.missionId) {
      throw new HttpException('missionId is required', HttpStatus.BAD_REQUEST);
    }
    const mission = await this.authorization.requireResolvedScope(
      authority,
      { kind: 'mission', missionId: body.missionId },
      'write',
    );
    if (body.metadata?.mission?.id !== body.missionId) {
      throw new HttpException({ code: 'resource.not-found' }, HttpStatus.NOT_FOUND);
    }
    if (body.metadata.document) {
      await this.authorization.requireMissionDocument(body.missionId, body.metadata.document.id);
    }
    for (const goal of body.metadata?.goals ?? []) {
      const goalAccess = await this.authorization.requireResolvedScope(
        authority,
        { kind: 'goal', goalId: goal.id },
        'write',
      );
      if (
        mission.scope.teamId !== goalAccess.scope.teamId ||
        mission.scope.projectId !== goalAccess.scope.projectId
      ) {
        throw new HttpException({ code: 'resource.not-found' }, HttpStatus.NOT_FOUND);
      }
      await this.authorization.requireGoalMission(goal.id, body.missionId);
    }
    return this.commandBus.execute<
      ConfirmMissionDeployCommand,
      { ok: boolean; confirmedAt: string }
    >(new ConfirmMissionDeployCommand(body));
  }

  private readAuthority(request?: BoardSecurityHttpRequest): Promise<RequestAuthority> {
    return this.authorization.resolve(request ?? { headers: {} });
  }

  private async mutationAuthority(request?: BoardSecurityHttpRequest): Promise<RequestAuthority> {
    const securityRequest = request ?? { headers: {} };
    return this.authorization.resolveMutation(securityRequest);
  }

  private async storageMutationAuthority(
    request?: BoardSecurityHttpRequest,
  ): Promise<RequestAuthority> {
    const securityRequest = request ?? { headers: {} };
    const authority = await this.authorization.resolve(securityRequest);
    this.authorization.requireStorageManager(authority, { mutationRequest: securityRequest });
    return authority;
  }
}
