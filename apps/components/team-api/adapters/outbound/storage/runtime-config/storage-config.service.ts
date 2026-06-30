import { Inject, Injectable, Optional } from '@nestjs/common';
import {
  TEAM_RUNTIME_OPTIONS,
  resolveTeamRuntimeOptions,
  type ResolvedTeamRuntimeModuleOptions,
} from '../../../../composition/runtime/team-runtime.options.js';

export type StorageAdapterType = 'obsidian' | 'notion';

export interface StorageStatus {
  current?:           StorageAdapterType;
  available:          StorageAdapterType[];
  obsidianApiUrl?:    string;
  obsidianConfigured: boolean;
  notionConfigured:   boolean;
  revision?:          string;
  lastSyncedAt?:      string;
  itemCount?:         number;
  refreshMs?:         number;
  error?:             string;
}

@Injectable()
export class StorageConfigService {
  private _adapter?:              StorageAdapterType;
  private _notionToken?:          string;
  private _notionTeamsDbId?:      string;
  private _obsidianApiUrl?:       string;
  private _obsidianApiKey?:       string;
  private readonly runtimeOptions: ResolvedTeamRuntimeModuleOptions;

  constructor(
    @Optional()
    @Inject(TEAM_RUNTIME_OPTIONS)
    runtimeOptions?: ResolvedTeamRuntimeModuleOptions,
  ) {
    this.runtimeOptions = runtimeOptions ?? resolveTeamRuntimeOptions();
    this._adapter = this.runtimeOptions.defaultStorageAdapter;
  }

  get collabRoot(): string {
    return this.runtimeOptions.collabRoot;
  }

  // ── Getters / Setters ────────────────────────────────────────────────────────

  get adapter(): StorageAdapterType | undefined { return this._adapter; }

  async setAdapter(type: StorageAdapterType): Promise<void> {
    this._adapter = type;
  }

  get notionToken(): string {
    return this._notionToken ?? process.env['NOTION_API_KEY'] ?? '';
  }

  get notionTeamsDbId(): string {
    return this._notionTeamsDbId ?? process.env['NOTION_TEAMS_DB_ID'] ?? '';
  }

  get obsidianApiUrl(): string {
    return this._obsidianApiUrl ?? process.env['OBSIDIAN_API_URL'] ?? '';
  }

  get obsidianApiKey(): string {
    return this._obsidianApiKey ?? process.env['OBSIDIAN_API_KEY'] ?? '';
  }

  async configure(dto: {
    adapter?:              StorageAdapterType;
    notionToken?:          string;
    notionTeamsDbId?:      string;
    obsidianApiUrl?:       string;
    obsidianApiKey?:       string;
  }): Promise<void> {
    if (dto.adapter               !== undefined) this._adapter              = dto.adapter;
    if (dto.notionToken           !== undefined) this._notionToken          = dto.notionToken;
    if (dto.notionTeamsDbId       !== undefined) this._notionTeamsDbId      = dto.notionTeamsDbId;
    if (dto.obsidianApiUrl        !== undefined) this._obsidianApiUrl       = dto.obsidianApiUrl;
    if (dto.obsidianApiKey        !== undefined) this._obsidianApiKey       = dto.obsidianApiKey;
  }

  // ── Computed ─────────────────────────────────────────────────────────────────

  get notionConfigured(): boolean {
    return !!(this.notionToken && this.notionTeamsDbId);
  }

  get obsidianConfigured(): boolean {
    return !!(this.obsidianApiUrl && this.obsidianApiKey);
  }

  get refreshMs(): number {
    const configured = Number(process.env['STORAGE_REFRESH_MS']);
    if (Number.isFinite(configured) && configured >= 0) return configured;
    if (!this._adapter) return 0;
    return this._adapter === 'notion' ? 30_000 : 2_000;
  }

  get status(): StorageStatus {
    return {
      ...(this._adapter ? { current: this._adapter } : {}),
      available:          ['obsidian', 'notion'],
      obsidianApiUrl:     this.obsidianConfigured ? this.obsidianApiUrl : undefined,
      obsidianConfigured: this.obsidianConfigured,
      notionConfigured:   this.notionConfigured,
    };
  }
}
