import { createHash } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import type { TeamStoreRecord } from '@collab/feature-team-collaboration/read-model';
import { StorageConfigService } from './runtime-config/storage-config.service.js';
import type { StorageAdapterType, StorageStatus } from './runtime-config/storage-config.service.js';
import { TeamStorageAdapterFactory } from '../../../composition/team-storage/team-storage-adapter.factory.js';

@Injectable()
export class TeamStorageSession {
  private teams: TeamStoreRecord[] = [];
  private loadedAt = 0;
  private revision = 'unloaded';
  private lastSyncedAt?: string;
  private lastError?: string;
  private reloadPromise?: Promise<void>;

  constructor(
    @Inject(StorageConfigService)
    private readonly config: StorageConfigService,
    @Inject(TeamStorageAdapterFactory)
    private readonly adapters: TeamStorageAdapterFactory,
  ) {}

  async ensureFresh(): Promise<void> {
    if (Date.now() - this.loadedAt < this.config.refreshMs) return;
    await this.reloadFromAdapter(this.config.adapter);
  }

  async setAdapter(adapter: StorageAdapterType): Promise<void> {
    await this.reloadFromAdapter(adapter, true);
    await this.config.setAdapter(adapter);
  }

  async reload(): Promise<void> {
    await this.reloadFromAdapter(this.config.adapter);
  }

  allTeams(): TeamStoreRecord[] {
    return this.teams;
  }

  get status(): StorageStatus {
    return {
      ...this.config.status,
      revision: this.revision,
      lastSyncedAt: this.lastSyncedAt,
      itemCount: this.teams.length,
      refreshMs: this.config.refreshMs,
      error: this.lastError,
    };
  }

  private async reloadFromAdapter(
    adapter: StorageAdapterType | undefined,
    propagateError = false,
  ): Promise<void> {
    if (this.reloadPromise) return this.reloadPromise;

    const reload = (async () => {
      try {
        const { reader } = this.adapters.createReader(adapter);
        const loaded = await reader.loadTeams();
        const adapterLabel = adapter ?? 'none';

        this.teams = loaded;
        this.revision = createHash('sha1')
          .update(adapterLabel)
          .update(JSON.stringify(loaded))
          .digest('hex')
          .slice(0, 12);
        this.lastSyncedAt = new Date().toISOString();
        this.lastError = !adapter
          ? '저장소 adapter가 설정되지 않았습니다.'
          : loaded.length === 0
            ? `${adapter} 저장소에 팀 데이터가 없습니다. Vault에 팀 정보를 추가하세요.`
            : undefined;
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
