import 'reflect-metadata';
import {
  Controller, Get, Post, Patch, Delete, Body, HttpCode, HttpException, HttpStatus,
} from '@nestjs/common';
import type { PreparedDocumentGraph } from '@collab/engine';
import type { GoalStatusDto } from '@collab/service-workspace';
import { PreparedGraphService } from './prepared-graph.service.js';
import {
  WorkspaceReadRepository,
  type WorkspaceStorageStatus,
} from './store/workspace-read.repository.js';
import type { WorkspaceStorageAdapter } from './store/workspace-projection.js';
import { WorkspaceStorageConfigService } from './store/workspace-storage-config.service.js';
import { MissionOverlayService } from './store/mission-overlay.service.js';

function requireAdapter(adapter: unknown): WorkspaceStorageAdapter {
  if (adapter !== 'obsidian' && adapter !== 'notion') {
    throw new HttpException(
      'adapter must be one of: obsidian, notion',
      HttpStatus.BAD_REQUEST,
    );
  }
  return adapter;
}

interface ConfigureStorageBody {
  adapter:              WorkspaceStorageAdapter;
  notionToken?:         string;
  notionDocumentsDbId?: string;
  obsidianApiUrl?:      string;
  obsidianApiKey?:      string;
}

interface TestStorageBody {
  adapter:              WorkspaceStorageAdapter;
  notionToken?:         string;
  notionDocumentsDbId?: string;
  obsidianApiUrl?:      string;
  obsidianApiKey?:      string;
  areaIds?:             string[];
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
  missionId:   string;
  reportId:    string;
  title:       string;
  confirmedAt: string;
  metadata: {
    document?: { id: string; title: string };
    mission: {
      id:             string;
      title:          string;
      teamName:       string;
      assigneeId?:    string;
      collaboratorIds: string[];
      reviewerIds:     string[];
    };
    goals: Array<{
      id:         string;
      title:      string;
      category:   string;
      agentKind?: string | null;
      status?:    string;
      progress?:  number;
    }>;
  };
}

@Controller('admin')
export class AdminController {
  constructor(
    private readonly preparedGraph: PreparedGraphService,
    private readonly repository: WorkspaceReadRepository,
    private readonly config: WorkspaceStorageConfigService,
    private readonly missionOverlay: MissionOverlayService,
  ) {}

  @Get('storage')
  getStorage(): WorkspaceStorageStatus {
    return this.repository.status;
  }

  @Post('storage')
  @HttpCode(200)
  async setStorage(
    @Body() body: { adapter?: WorkspaceStorageAdapter },
  ): Promise<WorkspaceStorageStatus> {
    const adapter = requireAdapter(body?.adapter);
    await this.repository.setAdapter(adapter);
    return this.repository.status;
  }

  @Post('storage/configure')
  @HttpCode(200)
  async configureStorage(
    @Body() body: ConfigureStorageBody,
  ): Promise<WorkspaceStorageStatus> {
    requireAdapter(body?.adapter);
    const { adapter: _adapter, ...creds } = body;
    await this.config.configure(creds);
    await this.repository.reload();
    return this.repository.status;
  }

  @Post('storage/test')
  @HttpCode(200)
  async testStorage(
    @Body() body: TestStorageBody,
  ): Promise<{ ok: boolean; documentCount?: number; error?: string }> {
    const adapter = requireAdapter(body?.adapter);
    const { notionToken, notionDocumentsDbId, obsidianApiUrl, obsidianApiKey, areaIds } = body ?? {};
    return this.repository.testAdapter(adapter, { notionToken, notionDocumentsDbId, obsidianApiUrl, obsidianApiKey, areaIds });
  }

  @Post('storage/reload')
  @HttpCode(200)
  async reloadStorage(): Promise<WorkspaceStorageStatus & { manifestSync?: { synced: number; skipped: number; errors: number } }> {
    await this.repository.reload();
    let manifestSync: { synced: number; skipped: number; errors: number } | undefined;
    const { current, notionConfigured } = this.repository.status;
    if (current === 'notion' && notionConfigured) {
      manifestSync = await this.repository.syncNotionManifests({
        scope: 'full',
        triggeredBy: 'manual-sync',
      });
    }
    return { ...this.repository.status, manifestSync };
  }

  @Post('graph')
  @HttpCode(200)
  setGraph(@Body() body: PreparedDocumentGraph): { ok: boolean } {
    if (!body || typeof body !== 'object') {
      throw new HttpException('Valid PreparedDocumentGraph body required', HttpStatus.BAD_REQUEST);
    }
    this.preparedGraph.set(body);
    return { ok: true };
  }

  @Delete('graph')
  @HttpCode(200)
  clearGraph(): { ok: boolean } {
    this.preparedGraph.clear();
    return { ok: true };
  }

  // ── Mission command endpoints ─────────────────────────────────────────────────

  @Post('mission/assign')
  @HttpCode(200)
  assignMission(@Body() body: AssignMissionBody): { ok: boolean } {
    if (!body?.goalId || !body?.assigneeId) {
      throw new HttpException('goalId and assigneeId are required', HttpStatus.BAD_REQUEST);
    }
    this.missionOverlay.assign(body.goalId, body.assigneeId);
    return { ok: true };
  }

  @Post('mission/unassign')
  @HttpCode(200)
  unassignMission(@Body() body: UnassignMissionBody): { ok: boolean } {
    if (!body?.goalId) {
      throw new HttpException('goalId is required', HttpStatus.BAD_REQUEST);
    }
    this.missionOverlay.unassign(body.goalId);
    return { ok: true };
  }

  @Patch('mission/goal')
  @HttpCode(200)
  updateMissionGoal(@Body() body: UpdateMissionGoalBody): { ok: boolean } {
    if (!body?.goalId) {
      throw new HttpException('goalId is required', HttpStatus.BAD_REQUEST);
    }
    if (body.status !== undefined || body.progress !== undefined) {
      this.missionOverlay.updateGoal(body.goalId, {
        status: body.status,
        progress: body.progress,
      });
    }
    return { ok: true };
  }

  @Post('mission/extract')
  @HttpCode(200)
  extractMissions(@Body() body: ExtractMissionsBody): { ok: boolean; extracted: string[]; skipped: string[] } {
    if (!body?.documentId || !Array.isArray(body?.sourceAnchorIds) || body.sourceAnchorIds.length === 0) {
      throw new HttpException('documentId and sourceAnchorIds are required', HttpStatus.BAD_REQUEST);
    }
    const novel = this.missionOverlay.recordExtraction(body.documentId, body.sourceAnchorIds);
    const skipped = body.sourceAnchorIds.filter(id => !novel.includes(id));
    if (novel.length > 0) {
      void this.repository.writeExtractionRecord(body.documentId, novel).catch(err =>
        console.warn('[extractMissions] 저장 실패:', err),
      );
    }
    return { ok: true, extracted: novel, skipped };
  }

  @Post('mission/set-active')
  @HttpCode(200)
  async setMissionActive(
    @Body() body: { missionId: string; documentId?: string },
  ): Promise<{ ok: boolean }> {
    if (!body?.missionId) {
      throw new HttpException('missionId is required', HttpStatus.BAD_REQUEST);
    }
    this.missionOverlay.setActive(body.missionId);
    if (body.documentId) {
      void this.repository.updateSidecarMissionStatus(body.missionId, body.documentId, 'active').catch(err =>
        console.warn('[setMissionActive] 저장 실패:', err),
      );
    }
    return { ok: true };
  }

  @Post('mission/confirm-deploy')
  @HttpCode(200)
  async confirmMissionDeploy(
    @Body() body: ConfirmMissionDeployBody,
  ): Promise<{ ok: boolean; confirmedAt: string }> {
    if (!body?.missionId) {
      throw new HttpException('missionId is required', HttpStatus.BAD_REQUEST);
    }
    this.missionOverlay.confirmDeploy(body.missionId, body.reportId);
    void this.repository.writeMissionDeployRecord(body).catch(err =>
      console.warn('[confirmMissionDeploy] 저장 실패:', err),
    );
    return { ok: true, confirmedAt: body.confirmedAt ?? new Date().toISOString() };
  }
}
