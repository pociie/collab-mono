import { Inject, Injectable } from '@nestjs/common';
import type { WorkspaceStoreSnapshot } from '@collab/feature-workspace-model/read-model';
import type { WorkspaceStorageAdapterKind as WorkspaceStorageAdapter } from '@collab/feature-workspace-model/inbound';
import { WorkspaceStorageAdapterFactory } from '../../../composition/workspace-storage/workspace-storage-adapter.factory.js';
import { WorkspaceStorageConfigService } from './runtime-config/workspace-storage-config.service.js';

export interface WorkspaceStorageStatus {
  current?: WorkspaceStorageAdapter;
  available: WorkspaceStorageAdapter[];
  obsidianApiUrl?: string;
  obsidianConfigured: boolean;
  notionConfigured: boolean;
  notionDocumentsUrl?: string;
  revision: string;
  lastSyncedAt?: string;
  itemCount: number;
  refreshMs: number;
  error?: string;
}

function emptySnapshot(source: WorkspaceStorageAdapter | 'none'): WorkspaceStoreSnapshot {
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
export class WorkspaceStorageSession {
  private currentSnapshot: WorkspaceStoreSnapshot;
  private loadedAt = 0;
  private reloadPromise?: Promise<void>;
  private lastError?: string;

  constructor(
    @Inject(WorkspaceStorageConfigService)
    private readonly config: WorkspaceStorageConfigService,
    @Inject(WorkspaceStorageAdapterFactory)
    private readonly adapters: WorkspaceStorageAdapterFactory,
  ) {
    this.currentSnapshot = emptySnapshot(config.adapter ?? 'none');
  }

  async setAdapter(adapter: WorkspaceStorageAdapter): Promise<void> {
    await this.reloadFromAdapter(adapter, true);
    await this.config.setAdapter(adapter);
  }

  async reload(): Promise<void> {
    await this.reloadFromAdapter(this.config.adapter);
  }

  async reloadFrom(adapter: WorkspaceStorageAdapter, propagateError = false): Promise<void> {
    await this.reloadFromAdapter(adapter, propagateError);
  }

  async ensureFresh(): Promise<void> {
    if (Date.now() - this.loadedAt < this.config.refreshMs) return;
    await this.reload();
  }

  get snapshot(): WorkspaceStoreSnapshot {
    return this.currentSnapshot;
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
      revision: this.currentSnapshot.revision,
      lastSyncedAt: this.currentSnapshot.syncedAt || undefined,
      itemCount: this.currentSnapshot.documentCount,
      refreshMs: this.config.refreshMs,
      error: this.lastError,
    };
  }

  private async reloadFromAdapter(
    adapter: WorkspaceStorageAdapter | undefined,
    propagateError = false,
  ): Promise<void> {
    if (this.reloadPromise) return this.reloadPromise;

    const reload = (async () => {
      try {
        const next = await this.adapters.createReader(adapter).loadSnapshot();

        this.currentSnapshot = next;
        this.lastError = adapter ? undefined : '저장소 adapter가 설정되지 않았습니다.';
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
