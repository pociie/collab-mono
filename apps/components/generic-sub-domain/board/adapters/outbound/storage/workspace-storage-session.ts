import { Inject, Injectable } from '@nestjs/common';
import type { WorkspaceStoreSnapshot } from '@collab/feature-workspace-model/read-model';
import type { WorkspaceStorageAdapterKind as WorkspaceStorageAdapter } from '@collab/feature-workspace-model/inbound';
import { WorkspaceStorageAdapterFactory } from '../../../composition/workspace-storage/workspace-storage-adapter.factory.js';
import { WorkspaceStorageConfigService } from './runtime-config/workspace-storage-config.service.js';

export interface WorkspaceStorageStatus {
  current?: WorkspaceStorageAdapter;
  available: WorkspaceStorageAdapter[];
  obsidianConfigured: boolean;
  notionConfigured: boolean;
  revision: string;
  lastSyncedAt?: string;
  itemCount: number;
  refreshMs: number;
  error?: 'storage.unavailable' | 'storage.unconfigured';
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
  private lastError?: WorkspaceStorageStatus['error'];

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
    return {
      current: this.config.adapter,
      available: this.config.available,
      obsidianConfigured: this.config.obsidianConfigured,
      notionConfigured: this.config.notionConfigured,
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
        this.lastError = adapter ? undefined : 'storage.unconfigured';
      } catch (error) {
        this.lastError = 'storage.unavailable';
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
