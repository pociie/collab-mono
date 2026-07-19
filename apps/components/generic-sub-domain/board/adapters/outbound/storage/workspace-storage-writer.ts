import { Inject, Injectable } from '@nestjs/common';
import { createWorkspaceStorageWriter } from '@collab/feature-workspace-model/composition';
import type { WorkspaceSidecarSyncContext } from '@collab/feature-workspace-model/composition';
import type { WriteMissionDeployRecordInput } from '@collab/feature-workspace-model/inbound';
import type {
  CreateWorkspaceDocumentInput,
  CreateWorkspaceDocumentResult,
} from '@collab/app-board';
import { WorkspaceStorageAdapterFactory } from '../../../composition/workspace-storage/workspace-storage-adapter.factory.js';
import { WorkspaceStorageConfigService } from './runtime-config/workspace-storage-config.service.js';
import { WorkspaceStorageSession } from './workspace-storage-session.js';

@Injectable()
export class WorkspaceStorageWriter {
  constructor(
    @Inject(WorkspaceStorageConfigService)
    private readonly config: WorkspaceStorageConfigService,
    @Inject(WorkspaceStorageAdapterFactory)
    private readonly adapters: WorkspaceStorageAdapterFactory,
    @Inject(WorkspaceStorageSession)
    private readonly session: WorkspaceStorageSession,
  ) {}

  async syncNotionManifests(
    context: WorkspaceSidecarSyncContext,
  ): Promise<{ synced: number; skipped: number; errors: number }> {
    return createWorkspaceStorageWriter(this.dependencies()).syncNotionManifests(context);
  }

  async createDocument(
    input: CreateWorkspaceDocumentInput,
  ): Promise<CreateWorkspaceDocumentResult> {
    return createWorkspaceStorageWriter(this.dependencies()).createDocument(input);
  }

  async writeMissionDeployRecord(body: WriteMissionDeployRecordInput): Promise<void> {
    await createWorkspaceStorageWriter(this.dependencies()).writeMissionDeployRecord(body);
  }

  async writeExtractionRecord(documentId: string, extractedAnchorIds: string[]): Promise<void> {
    await createWorkspaceStorageWriter(this.dependencies()).writeExtractionRecord({
      documentId,
      extractedAnchorIds,
    });
  }

  async updateSidecarMissionStatus(
    missionId: string,
    documentId: string,
    status: 'deployed' | 'active' | 'pending',
  ): Promise<void> {
    await createWorkspaceStorageWriter(this.dependencies()).updateMissionStatus({
      missionId,
      documentId,
      status,
    });
  }

  private dependencies() {
    return {
      readStatus: () => ({
        adapter: this.config.adapter,
        obsidianConfigured: this.config.obsidianConfigured,
        notionConfigured: this.config.notionConfigured,
        defaultTeamId: this.config.defaultTeamId,
      }),
      readSnapshot: () => this.session.snapshot,
      reloadFrom: (adapter: 'obsidian' | 'notion', propagateError: boolean) =>
        this.session.reloadFrom(adapter, propagateError),
      createObsidianWriter: (defaultTeamId?: string) =>
        this.adapters.createObsidianAdapter({}, defaultTeamId),
      createNotionWriter: () => this.adapters.createNotionAdapter(),
    };
  }
}
