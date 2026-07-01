import { createHash } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import type { TeamStoreRecord } from '@collab/feature-team-collaboration/read-model';
import {
  StorageConfigService,
  type StorageAdapterType,
  type StorageStatus,
} from './runtime-config/storage-config.service.js';
import { TeamStorageAdapterFactory } from '../../../composition/team-storage/team-storage-adapter.factory.js';
import {
  parseDevBootstrapEnv,
  validateDevBootstrap,
  type DevBootstrapResult,
} from './dev-bootstrap.js';

@Injectable()
export class TeamStorageSession {
  private teams: TeamStoreRecord[] = [];
  private loadedAt = 0;
  private revision = 'unloaded';
  private lastSyncedAt?: string;
  private lastError?: string;
  private reloadPromise?: Promise<void>;
  private _bootstrap: DevBootstrapResult | undefined;

  constructor(
    private readonly config: StorageConfigService,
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

  get bootstrap(): DevBootstrapResult | undefined {
    return this._bootstrap;
  }

  get status(): StorageStatus {
    return {
      ...this.config.status,
      revision:     this.revision,
      lastSyncedAt: this.lastSyncedAt,
      itemCount:    this.teams.length,
      refreshMs:    this.config.refreshMs,
      error:        this.lastError,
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

        this.teams        = loaded;
        this.revision     = createHash('sha1')
          .update(adapterLabel)
          .update(JSON.stringify(loaded))
          .digest('hex')
          .slice(0, 12);
        this.lastSyncedAt = new Date().toISOString();
        this.lastError    = !adapter
          ? '저장소 adapter가 설정되지 않았습니다.'
          : loaded.length === 0
            ? `${adapter} 저장소에 팀 데이터가 없습니다. Vault에 팀 정보를 추가하세요.`
            : undefined;
        this._bootstrap   = validateDevBootstrap(parseDevBootstrapEnv(), loaded);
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
