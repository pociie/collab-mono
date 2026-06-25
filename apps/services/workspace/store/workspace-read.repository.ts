import { Injectable } from '@nestjs/common';
import type { OnModuleInit } from '@nestjs/common';
import { stringify, parse as parseYaml } from 'yaml';
import type {
  MissionWorkspaceSummaryDto,
  CreateWorkspaceDocumentInput,
  CreateWorkspaceDocumentResult,
  WorkspaceDashboardDeadlinesDto,
  WorkspaceDashboardOverviewDto,
  WorkspaceDataDto,
} from '@collab/service-workspace';
import { WorkspaceObsidianAdapter } from './workspace-obsidian.adapter.js';
import { ObsidianApiClient } from './obsidian-api-client.js';
import {
  WorkspaceNotionAdapter,
  type SidecarSyncContext,
} from './workspace-notion.adapter.js';
import {
  projectWorkspaceOverview,
  projectWorkspaceData,
  type WorkspaceStorageAdapter,
  type WorkspaceStoreSnapshot,
} from './workspace-projection.js';
import { WorkspaceStorageConfigService } from './workspace-storage-config.service.js';

export interface WorkspaceStorageStatus {
  current: WorkspaceStorageAdapter;
  available: WorkspaceStorageAdapter[];
  obsidianApiUrl?: string;
  obsidianConfigured: boolean;
  notionConfigured: boolean;
  notionDocumentsUrl?: string;
  revision: string;
  lastSyncedAt?: string;
  documentCount: number;
  refreshMs: number;
  error?: string;
}

function emptySnapshot(source: WorkspaceStorageAdapter): WorkspaceStoreSnapshot {
  return {
    source,
    revision: 'unloaded',
    syncedAt: '',
    documentCount: 0,
    documents: [],
    overviews: [],
    summaries: [],
    deadlines: [],
    excludedDocumentCount: 0,
  };
}

@Injectable()
export class WorkspaceReadRepository implements OnModuleInit {
  private snapshot: WorkspaceStoreSnapshot;
  private loadedAt = 0;
  private reloadPromise?: Promise<void>;
  private lastError?: string;

  constructor(private readonly config: WorkspaceStorageConfigService) {
    this.snapshot = emptySnapshot(config.adapter);
  }

  async onModuleInit(): Promise<void> {
    await this.reloadFromAdapter(this.config.adapter);
  }

  async setAdapter(adapter: WorkspaceStorageAdapter): Promise<void> {
    await this.reloadFromAdapter(adapter, true);
    await this.config.setAdapter(adapter);
  }

  async reload(): Promise<void> {
    await this.reloadFromAdapter(this.config.adapter);
  }

  async ensureFresh(): Promise<void> {
    if (Date.now() - this.loadedAt < this.config.refreshMs) return;
    await this.reload();
  }

  get status(): WorkspaceStorageStatus {
    const dbId = this.config.notionConfigured ? this.config.notionDocumentsDbId : undefined;
    return {
      current: this.config.adapter,
      available: this.config.available,
      obsidianApiUrl: this.config.obsidianConfigured ? this.config.obsidianApiUrl : undefined,
      obsidianConfigured: this.config.obsidianConfigured,
      notionConfigured: this.config.notionConfigured,
      notionDocumentsUrl: dbId ? `https://www.notion.so/${dbId.replace(/-/g, '')}` : undefined,
      revision: this.snapshot.revision,
      lastSyncedAt: this.snapshot.syncedAt || undefined,
      documentCount: this.snapshot.documentCount,
      refreshMs: this.config.refreshMs,
      error: this.lastError,
    };
  }

  async testAdapter(
    adapter: WorkspaceStorageAdapter,
    overrides: {
      notionToken?: string;
      notionDocumentsDbId?: string;
      obsidianApiUrl?: string;
      obsidianApiKey?: string;
      areaIds?: string[];
    } = {},
  ): Promise<{
    ok: boolean;
    documentCount?: number;
    obsidianVersion?: string;
    obsidianKindFolders?: string[];
    notionTypeOptions?: string[];
    missingProperties?: string[];
    foundDbId?: string;
    isNewDb?: boolean;
    needsInit?: boolean;
    error?: string;
  }> {
    try {
      if (adapter === 'obsidian') {
        const apiUrl = overrides.obsidianApiUrl ?? this.config.obsidianApiUrl;
        const apiKey = overrides.obsidianApiKey ?? this.config.obsidianApiKey;
        const areaIds = overrides.areaIds ?? [];
        const obsidian = new WorkspaceObsidianAdapter(
          apiUrl,
          apiKey,
          process.env['ACTIVE_TEAM_ID'] ?? 'product',
        );

        // Verify connectivity and authentication via the ping endpoint.
        const pingResult = await obsidian.ping();
        if (!pingResult.authenticated) {
          throw new Error('Obsidian API 인증에 실패했습니다. API Key를 확인하세요.');
        }
        const obsidianVersion = pingResult.versions?.obsidian ?? pingResult.manifest?.version;

        // Auto-initialize vault structure if missing
        const needsInit = await obsidian.needsInitialization();
        if (needsInit && areaIds.length > 0) {
          await obsidian.initializeVaultStructure(areaIds);
        }

        const kindFolders = await obsidian.listKindFolders();
        const snapshot = await obsidian.loadSnapshot();
        return {
          ok: true,
          documentCount: snapshot.documentCount,
          obsidianVersion,
          obsidianKindFolders: kindFolders,
          needsInit: needsInit && areaIds.length === 0,
        };
      } else {
        const token = overrides.notionToken ?? this.config.notionToken;
        const dbId = overrides.notionDocumentsDbId ?? this.config.notionDocumentsDbId;
        const areaIds = overrides.areaIds ?? [];
        const notionAdapter = new WorkspaceNotionAdapter(token, dbId, process.env['ACTIVE_TEAM_ID'] ?? 'product');

        // Find or create the Documents database
        const { id: resolvedDbId, isNew } = await notionAdapter.findOrCreateDatabase();

        // Auto-configure if DB was found and config is empty
        if (resolvedDbId && !this.config.notionDocumentsDbId) {
          await this.config.configure({ notionDocumentsDbId: resolvedDbId });
        }

        // Ensure schema is up-to-date
        const schema = await notionAdapter.ensureSchema(areaIds);

        const snapshot = await notionAdapter.loadSnapshot();
        return {
          ok: true,
          documentCount: snapshot.documentCount,
          notionTypeOptions: schema.typeOptions,
          missingProperties: schema.missingProperties,
          foundDbId: resolvedDbId !== dbId ? resolvedDbId : undefined,
          isNewDb: isNew,
        };
      }
    } catch (error) {
      return { ok: false, error: error instanceof Error ? error.message : String(error) };
    }
  }

  async syncNotionManifests(
    context: SidecarSyncContext,
  ): Promise<{ synced: number; skipped: number; errors: number }> {
    if (!this.config.notionConfigured) return { synced: 0, skipped: 0, errors: 0 };
    const adapter = new WorkspaceNotionAdapter(
      this.config.notionToken,
      this.config.notionDocumentsDbId,
      process.env['ACTIVE_TEAM_ID'] ?? 'product',
    );
    return adapter.syncAllManifests(context);
  }

  async createDocument(
    input: CreateWorkspaceDocumentInput,
  ): Promise<CreateWorkspaceDocumentResult> {
    if (this.config.adapter !== 'obsidian' || !this.config.obsidianConfigured) {
      throw new Error('문서 작성은 현재 Obsidian 저장소가 활성화된 경우에만 지원됩니다.');
    }

    const adapter = new WorkspaceObsidianAdapter(
      this.config.obsidianApiUrl,
      this.config.obsidianApiKey,
      process.env['ACTIVE_TEAM_ID'] ?? input.teamId,
    );
    const result = await adapter.createDocument(input);

    await this.reloadFromAdapter('obsidian', true);

    return {
      documentId: result.documentId,
      path: result.path,
      revision: this.snapshot.revision,
      syncedAt: this.snapshot.syncedAt || undefined,
    };
  }

  findWorkspaceData(teamId: string, projectId?: string): WorkspaceDataDto {
    const teamDocs = this.snapshot.documents.filter(
      doc =>
        (doc.doc.teamId ?? 'default') === teamId &&
        // Docs with an empty/unset projectId (e.g. Notion rows missing the ProjectId field)
        // are treated as "unassigned" and shown in every project scope.
        (projectId ? (!doc.doc.projectId || doc.doc.projectId === projectId) : true),
    );
    return projectWorkspaceData(
      teamDocs,
      this.snapshot.source,
      this.snapshot.revision,
      this.snapshot.syncedAt,
    );
  }

  findDashboardOverview(
    teamId: string,
    activeDocId?: string,
  ): WorkspaceDashboardOverviewDto | undefined {
    const teamDocs = this.snapshot.documents.filter(
      doc => (doc.doc.teamId ?? 'default') === teamId,
    );
    return projectWorkspaceOverview(
      teamDocs,
      this.snapshot.source,
      this.snapshot.revision,
      this.snapshot.syncedAt,
      activeDocId,
      this.snapshot.workAreaCatalog,
    );
  }

  findMissionSummary(missionId: string): MissionWorkspaceSummaryDto | undefined {
    return this.snapshot.summaries.find(s => s.missionId === missionId);
  }

  findDashboardDeadlines(teamId: string): WorkspaceDashboardDeadlinesDto | undefined {
    return this.snapshot.deadlines.find(d => d.teamId === teamId);
  }

  async writeMissionDeployRecord(body: {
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
  }): Promise<void> {
    if (this.config.adapter !== 'obsidian' || !this.config.obsidianConfigured) return;

    const record = {
      missionId: body.missionId,
      reportId: body.reportId,
      title: body.title,
      confirmedAt: body.confirmedAt,
      document: body.metadata.document ?? null,
      mission: body.metadata.mission,
      goals: body.metadata.goals,
    };

    const client = new ObsidianApiClient(this.config.obsidianApiUrl, this.config.obsidianApiKey);
    const path = `collab/missions/${body.missionId}/deploy-record.yaml`;
    await client.writeFile(path, stringify(record));
  }

  async writeExtractionRecord(documentId: string, extractedAnchorIds: string[]): Promise<void> {
    if (this.config.adapter !== 'obsidian' || !this.config.obsidianConfigured) return;
    const client = new ObsidianApiClient(this.config.obsidianApiUrl, this.config.obsidianApiKey);
    const path = `collab/missions/extraction-records/${documentId}.yaml`;
    let existing: { extractedAt: string; anchorIds: string[] }[] = [];
    try {
      const raw = await client.readFile(path);
      const parsed = parseYaml(raw);
      if (Array.isArray(parsed)) existing = parsed;
    } catch {
      // file doesn't exist yet — start fresh
    }
    existing.push({ extractedAt: new Date().toISOString(), anchorIds: extractedAnchorIds });
    await client.writeFile(path, stringify(existing));
  }

  async updateSidecarMissionStatus(
    missionId: string,
    documentId: string,
    status: 'deployed' | 'active' | 'pending',
  ): Promise<void> {
    if (this.config.adapter !== 'obsidian' || !this.config.obsidianConfigured) return;

    const doc = this.snapshot.documents.find(d => d.doc.id === documentId);
    if (!doc) return;

    const sidecarPath = `collab/documents/${doc.doc.projectId}/${doc.doc.workAreaId}/${doc.doc.id}/${doc.doc.id}.collab.yaml`;
    const client = new ObsidianApiClient(this.config.obsidianApiUrl, this.config.obsidianApiKey);

    let sidecar: Record<string, unknown>;
    try {
      const raw = await client.readFile(sidecarPath);
      sidecar = parseYaml(raw) as Record<string, unknown>;
    } catch {
      return;
    }

    const missions = sidecar['missions'];
    if (!Array.isArray(missions)) return;

    let updated = false;
    for (const m of missions) {
      if (m && typeof m === 'object' && (m as Record<string, unknown>)['id'] === missionId) {
        (m as Record<string, unknown>)['status'] = status;
        updated = true;
      }
    }

    if (updated) {
      await client.writeFile(sidecarPath, stringify(sidecar));
    }
  }

  private async reloadFromAdapter(
    adapter: WorkspaceStorageAdapter,
    propagateError = false,
  ): Promise<void> {
    if (this.reloadPromise) return this.reloadPromise;

    const reload = (async () => {
      try {
        let next: WorkspaceStoreSnapshot;
        if (adapter === 'obsidian') {
          next = await new WorkspaceObsidianAdapter(
            this.config.obsidianApiUrl,
            this.config.obsidianApiKey,
            process.env['ACTIVE_TEAM_ID'] ?? 'product',
          ).loadSnapshot();
        } else {
          next = await new WorkspaceNotionAdapter(
            this.config.notionToken,
            this.config.notionDocumentsDbId,
            process.env['ACTIVE_TEAM_ID'] ?? 'product',
          ).loadSnapshot();
        }

        this.snapshot = next;
        this.lastError = undefined;
      } catch (error) {
        this.lastError = error instanceof Error ? error.message : String(error);
        if (propagateError) throw error;
      } finally {
        this.loadedAt = Date.now();
      }
    })();

    this.reloadPromise = reload;
    try {
      await reload;
    } finally {
      if (this.reloadPromise === reload) this.reloadPromise = undefined;
    }
  }
}
