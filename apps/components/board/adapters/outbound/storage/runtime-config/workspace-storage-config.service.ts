import { Inject, Injectable, Optional } from '@nestjs/common';
import type {
  WorkspaceStorageAdapterKind as WorkspaceStorageAdapter,
} from '@collab/feature-workspace-model/inbound';
import {
  WORKSPACE_RUNTIME_OPTIONS,
  resolveWorkspaceRuntimeOptions,
  type ResolvedWorkspaceRuntimeModuleOptions,
} from '../../../../composition/runtime/workspace-runtime.options.js';

@Injectable()
export class WorkspaceStorageConfigService {
  private currentAdapter?:       WorkspaceStorageAdapter;
  private _notionToken?:         string;
  private _notionDocumentsDbId?: string;
  private _obsidianApiUrl?:      string;
  private _obsidianApiKey?:      string;
  private readonly runtimeOptions: ResolvedWorkspaceRuntimeModuleOptions;

  constructor(
    @Optional()
    @Inject(WORKSPACE_RUNTIME_OPTIONS)
    runtimeOptions?: ResolvedWorkspaceRuntimeModuleOptions,
  ) {
    this.runtimeOptions = runtimeOptions ?? resolveWorkspaceRuntimeOptions();
    this.currentAdapter = this.runtimeOptions.defaultStorageAdapter;
  }

  get adapter(): WorkspaceStorageAdapter | undefined { return this.currentAdapter; }

  async setAdapter(adapter: WorkspaceStorageAdapter): Promise<void> {
    this.currentAdapter = adapter;
  }

  get notionToken(): string {
    return this._notionToken ?? process.env['NOTION_API_KEY'] ?? '';
  }

  get notionDocumentsDbId(): string {
    return (
      this._notionDocumentsDbId ??
      process.env['NOTION_DOCUMENTS_DB_ID'] ??
      process.env['NOTION_WORKSPACE_DB_ID'] ??
      ''
    );
  }

  get obsidianApiUrl(): string {
    return this._obsidianApiUrl ?? process.env['OBSIDIAN_API_URL'] ?? '';
  }

  get obsidianApiKey(): string {
    return this._obsidianApiKey ?? process.env['OBSIDIAN_API_KEY'] ?? '';
  }

  get defaultTeamId(): string {
    return this.runtimeOptions.defaultTeamId;
  }

  async configure(dto: {
    adapter?:             WorkspaceStorageAdapter;
    notionToken?:         string;
    notionDocumentsDbId?: string;
    obsidianApiUrl?:      string;
    obsidianApiKey?:      string;
  }): Promise<void> {
    if (dto.adapter             !== undefined) this.currentAdapter      = dto.adapter;
    if (dto.notionToken         !== undefined) this._notionToken         = dto.notionToken;
    if (dto.notionDocumentsDbId !== undefined) this._notionDocumentsDbId = dto.notionDocumentsDbId;
    if (dto.obsidianApiUrl      !== undefined) this._obsidianApiUrl      = dto.obsidianApiUrl;
    if (dto.obsidianApiKey      !== undefined) this._obsidianApiKey      = dto.obsidianApiKey;
  }

  get refreshMs(): number {
    const configured = Number(process.env['STORAGE_REFRESH_MS']);
    if (Number.isFinite(configured) && configured >= 0) return configured;
    if (!this.currentAdapter) return 0;
    return this.currentAdapter === 'notion' ? 30_000 : 2_000;
  }

  get available(): WorkspaceStorageAdapter[] {
    return ['obsidian', 'notion'];
  }

  get notionConfigured(): boolean {
    return !!(this.notionToken && this.notionDocumentsDbId);
  }

  get obsidianConfigured(): boolean {
    return !!(this.obsidianApiUrl && this.obsidianApiKey);
  }
}
